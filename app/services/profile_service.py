from app import db
from app.models import User, Job, JobApplication, Notification, NotificationType
from sqlalchemy import text
import json
import os
from flask import current_app
from app.utils import secure_unique_filename


def _delete_physical_file(relative_path):
    """Safely deletes a file from the static folder given its relative DB path."""
    if not relative_path:
        return
    try:
        # Construct the full absolute path to the file
        full_path = os.path.join(current_app.root_path, 'static', relative_path)
        # Normalize path for the current OS
        full_path = os.path.normpath(full_path)
        if os.path.exists(full_path):
            os.remove(full_path)
    except Exception as e:
        # Log error but do not crash the main process
        print(f"Error deleting file {relative_path}: {e}")


def get_full_profile(user):
    """
    Fetches a user's full profile using raw SQL, including role-specific details.
    Ensures that an applicant record exists if the user is an applicant.
    """
    if not user:
        return None

    # For Applicants, ensure a corresponding row exists in the 'applicant' table.
    if user.user_type.value == 'A':
        # SQL to fetch combined user and applicant data
        sql = text("""
            SELECT u.user_id, u.first_name, u.middle_name, u.last_name, u.email, u.phone_number, u.user_type, u.profile_picture,
                   a.about, a.skills, a.location, a.education, a.experiences
            FROM user u
            LEFT JOIN applicant a ON u.user_id = a.user_id
            WHERE u.user_id = :user_id
        """)
    # For Employers, fetch combined user and employer data
    elif user.user_type.value == 'E':
        sql = text("""
            SELECT u.user_id, u.first_name, u.middle_name, u.last_name, u.email, u.phone_number, u.user_type, u.profile_picture,
                   e.business_title, e.business_description, e.business_website, e.year_founded, e.position_title
            FROM user u
            LEFT JOIN employer e ON u.user_id = e.user_id
            WHERE u.user_id = :user_id
        """)
    else:
        # Fallback for users with no specific role (should be rare)
        return user.to_dict()

    result = db.session.execute(sql, {'user_id': user.user_id}).mappings().first()
    
    if result:
        profile_data = dict(result)
        # Process JSON fields, ensuring they are returned as lists, not strings
        for key in ['skills', 'education', 'experiences']:
            if key in profile_data:
                if isinstance(profile_data[key], str):
                    try:
                        profile_data[key] = json.loads(profile_data[key])
                    except json.JSONDecodeError:
                        profile_data[key] = []
                elif profile_data[key] is None:
                    profile_data[key] = []
        return profile_data
    return None


def update_user_profile(user, data):
    """Updates a user's profile from a dictionary of data using raw SQL."""
    
    # 1. Update `user` table fields
    user_fields = [k for k in ['first_name', 'middle_name', 'last_name', 'phone_number'] if k in data]
    if user_fields:
        set_clauses = [f"{field} = :{field}" for field in user_fields]
        sql_update_user = text(f"UPDATE user SET {', '.join(set_clauses)} WHERE user_id = :user_id")
        user_params = {field: data[field] for field in user_fields}
        user_params['user_id'] = user.user_id
        db.session.execute(sql_update_user, user_params)

    # 2. Update role-specific table
    if user.user_type.value == 'A':
        applicant_fields = [k for k in ['about', 'location', 'skills', 'education', 'experiences'] if k in data]
        if applicant_fields:
            set_clauses = [f"{field} = :{field}" for field in applicant_fields]
            sql_update_applicant = text(f"UPDATE applicant SET {', '.join(set_clauses)} WHERE user_id = :user_id")
            applicant_params = {}
            for key in applicant_fields:
                if key in ['skills', 'education', 'experiences']:
                    applicant_params[key] = json.dumps(data[key])
                else:
                    applicant_params[key] = data[key]
            applicant_params['user_id'] = user.user_id
            db.session.execute(sql_update_applicant, applicant_params)

    elif user.user_type.value == 'E':
        employer_fields = [k for k in ['business_title', 'business_description', 'business_website', 'year_founded', 'position_title'] if k in data]
        if employer_fields:
            set_clauses = [f"{field} = :{field}" for field in employer_fields]
            sql_update_employer = text(f"UPDATE employer SET {', '.join(set_clauses)} WHERE user_id = :user_id")
            employer_params = {field: data[field] for field in employer_fields}
            employer_params['user_id'] = user.user_id
            db.session.execute(sql_update_employer, employer_params)
    
    db.session.commit()
    # Fetch the newly updated profile to return the fresh data
    updated_user = User.query.get(user.user_id)
    return get_full_profile(updated_user)


def change_profile_picture(user, file):
    """
    Handles uploading a new profile picture, deleting the old one, and updating the DB.
    Returns the URL of the new picture.
    """
    # 1. Delete the old picture file if it exists
    if user.profile_picture:
        _delete_physical_file(user.profile_picture)

    # 2. Save the new file
    file_path = None # Initialize to avoid reference before assignment error
    try:
        unique_id = f"user_{user.user_id}"
        filename = secure_unique_filename(file.filename, unique_id)
        
        upload_path = current_app.config['UPLOAD_FOLDER_PROFILE_PIC']
        if not os.path.exists(upload_path):
            os.makedirs(upload_path)

        file_path = os.path.join(upload_path, filename)
        file.save(file_path)

        # 3. Update the database with the new URL
        url_path = os.path.join('uploads/profilepics', filename).replace('\\', '/')
        update_profile_picture_url(user.user_id, url_path)
        
        return f'/static/{url_path}'
    except Exception as e:
        # If saving or DB update fails, attempt to clean up the newly saved file
        if file_path and os.path.exists(file_path):
            os.remove(file_path)
        raise e # Re-raise the exception to be handled by the route

def delete_profile_picture(user_id):
    """
    Removes a user's profile picture from the database and the filesystem.
    """
    # This function removes the URL from DB and returns the old path
    old_picture_path = remove_profile_picture_url(user_id)
    # This helper deletes the physical file
    _delete_physical_file(old_picture_path)


def delete_account_and_files(user):
    """
    Deletes a user's account, including all associated files and sending necessary notifications.
    """
    # 1. Gather all info for side-effects (file deletion, notifications) BEFORE the main transaction.
    files_to_delete = []
    if user.profile_picture:
        files_to_delete.append(user.profile_picture)
    if hasattr(user, 'verification_doc') and user.verification_doc:
        files_to_delete.append(user.verification_doc)

    employer_ids_to_notify = []
    applicant_full_name = ""
    
    if user.user_type.value == 'A':
        applicant_full_name = ' '.join(filter(None, [user.first_name, user.middle_name, user.last_name]))
        
        # Get resume files and unique employer IDs for the applicant
        sql_get_applicant_data = text("""
            SELECT ja.resume_file, j.employer_id
            FROM jobapplication ja JOIN job j ON ja.job_id = j.job_id
            WHERE ja.applicant_id = :user_id
        """)
        results = db.session.execute(sql_get_applicant_data, {'user_id': user.user_id}).fetchall()
        
        unique_employer_ids = set()
        for row in results:
            if row.resume_file:
                files_to_delete.append(row.resume_file)
            if row.employer_id:
                unique_employer_ids.add(row.employer_id)
        employer_ids_to_notify = list(unique_employer_ids)

    elif user.user_type.value == 'E':
        # If employer is deleted, find all resumes from applicants who applied to their jobs
        employer_jobs = Job.query.filter_by(employer_id=user.user_id).all()
        for job in employer_jobs:
            job_apps = JobApplication.query.filter_by(job_id=job.job_id).all()
            for app in job_apps:
                if app.resume_file:
                    files_to_delete.append(app.resume_file)

    # 2. Delete the user record from the database.
    try:
        db.session.delete(user)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        raise e

    # 3. After successful commit, perform side-effects.
    
    # Delete all gathered files
    for file_path in files_to_delete:
        _delete_physical_file(file_path)

    # Send notifications to employers
    if employer_ids_to_notify:
        try:
            message = f'An applicant, "{applicant_full_name}", who applied to one of your jobs has deleted their account.'
            notifications_to_add = [
                Notification(user_id=emp_id, type=NotificationType.Applicant, message=message)
                for emp_id in employer_ids_to_notify
            ]
            if notifications_to_add:
                db.session.bulk_save_objects(notifications_to_add)
                db.session.commit()
        except Exception as e:
            print(f"ERROR: Failed to create notifications for employers: {e}")
            db.session.rollback()

def update_profile_picture_url(user_id, url):
    """Updates the profile picture URL for a user."""
    try:
        sql = text("UPDATE user SET profile_picture = :url WHERE user_id = :user_id")
        db.session.execute(sql, {'url': url, 'user_id': user_id})
        db.session.commit()
    
    except Exception as e:
        db.session.rollback()
        raise e


def remove_profile_picture_url(user_id):
    """
    Removes the profile picture URL for a user by setting it to NULL using raw SQL.
    Returns the path of the old picture if it existed.
    """
    old_picture_path = None
    try:
        # First, retrieve the existing picture URL to return it for file deletion.
        get_sql = text("SELECT profile_picture FROM user WHERE user_id = :user_id")
        old_picture_path = db.session.execute(get_sql, {'user_id': user_id}).scalar_one_or_none()
        
        # Then, update the profile_picture to NULL.
        # This is safe to run even if the picture is already NULL.
        update_sql = text("UPDATE user SET profile_picture = NULL WHERE user_id = :user_id")
        db.session.execute(update_sql, {'user_id': user_id})
        
        db.session.commit()

    except Exception as e:
        db.session.rollback()
        raise e  # Re-raise to be caught by the route handler

    return old_picture_path
