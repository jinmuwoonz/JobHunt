from datetime import datetime
from flask_login import current_user
from flask import current_app
from sqlalchemy import text
from app import db
from app.utils import secure_unique_filename
import os
import uuid

# --- Custom Exception ---
class JobServiceError(Exception):
    """Custom exception for job service failures."""
    pass

def _delete_resume_files(resume_file_paths):
    """Safely deletes a list of resume files from the filesystem."""
    static_folder_path = os.path.join(current_app.root_path, 'static')
    for relative_path in resume_file_paths:
        if not relative_path:
            continue
        try:
            full_path = os.path.join(static_folder_path, relative_path)
            full_path = os.path.normpath(full_path)

            if os.path.exists(full_path):
                os.remove(full_path)
            else:
                # This is not an error, just informational. The DB might have a path for a file that was already deleted.
                print(f"INFO: Resume file path not found, skipping deletion: {full_path}")
        except Exception as e:
            # Log the error and continue, so one failed deletion doesn't stop others.
            print(f"ERROR: Failed to delete resume file {relative_path}: {e}")

# --- Refactored Service Functions ---

def create_job(data):
    """Creates a new job after validating input."""
    try:
        salary_min = int(data['salary_min'])
        salary_max = int(data['salary_max'])

        if salary_min > salary_max:
            raise JobServiceError('Minimum Salary cannot be greater than Maximum Salary.')
        
        salary_range = f'{salary_min} - {salary_max}'

        sql_create_job = text("""
            INSERT INTO job (employer_id, title, description, requirements, location, employment_type, salary_range, status)
            VALUES (:uid, :title, :description, :requirements, :location, :employment_type, :salary_range, :status)
        """)
        db.session.execute(sql_create_job, {
            'uid': current_user.user_id,
            'title': data['title'],
            'description': data['description'],
            'requirements': data['requirements'],
            'location': data['location'],
            'employment_type': int(data['employment_type']),
            'salary_range': salary_range,
            'status': data.get('status', 'Closed')
        })
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f'Server error occurred: {e}')
        raise e

def update_job(job_id, employer_id, data):
    """Updates a job, ensuring it belongs to the employer."""
    try:
        salary_min = int(data['salary_min'])
        salary_max = int(data['salary_max'])

        if salary_min > salary_max:
            raise JobServiceError('Minimum Salary cannot be greater than Maximum Salary.')

        sql_update_job = text("""
            UPDATE job
            SET title = :title, description = :description, requirements = :requirements,
                location = :location, employment_type = :employment_type, salary_range = :salary_range,
                status = :status
            WHERE job_id = :job_id AND employer_id = :employer_id
        """)
        
        result = db.session.execute(sql_update_job, {
            'title': data['title'],
            'description': data['description'],
            'requirements': data['requirements'],
            'location': data['location'],
            'employment_type': int(data['employment_type']),
            'salary_range': f'{salary_min} - {salary_max}',
            'status': data['status'],
            'job_id': job_id,
            'employer_id': employer_id
        })

        if result.rowcount == 0:
            raise JobServiceError("Job not found or you don't have permission to edit this job.")
        
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f'Server error occurred: {e}')
        raise e

def job_delete(job_id, employer_id):
    """Deletes a job and its associated resume files."""
    
    # Step 1: Verify ownership and get resume file paths before the main transaction.
    sql_check_owner = text("SELECT job_id FROM job WHERE job_id = :job_id AND employer_id = :employer_id")
    if not db.session.execute(sql_check_owner, {'job_id': job_id, 'employer_id': employer_id}).fetchone():
        raise JobServiceError("Job not found or you don't have permission to delete this job.")

    sql_get_resumes = text('SELECT resume_file FROM jobapplication WHERE job_id = :job_id')
    resumes_result = db.session.execute(sql_get_resumes, {'job_id': job_id}).fetchall()
    resume_files_to_delete = [row[0] for row in resumes_result if row[0]]

    try:
        # Step 2: Perform the database deletion.
        sql_delete_job = text('DELETE FROM job WHERE job_id = :job_id AND employer_id = :employer_id')
        db.session.execute(sql_delete_job, {'job_id': job_id, 'employer_id': employer_id})
        
        db.session.commit()

    except Exception as e:
        # If the DB operation fails, roll back and exit before any filesystem changes.
        db.session.rollback()
        print(f'Server error occurred during DB operation: {e}')
        raise e

    # Step 3: Perform filesystem deletion now that the DB commit is successful.
    if resume_files_to_delete:
        _delete_resume_files(resume_files_to_delete)


def store_job_application(job_id, applicant_id, resume, cover_letter):
    """Stores a job application and increments the applicant count."""
    resume_filepath = None
    try:
        unique_id = f'{applicant_id}_{job_id}_{uuid.uuid4().hex}'
        resume_filename = secure_unique_filename(resume.filename, unique_id)
        
        resume_filepath = os.path.join(current_app.config['UPLOAD_FOLDER_RESUME'], resume_filename)
        resume.save(resume_filepath)
        
        resume_db_path = f'uploads/resumes/{resume_filename}'
        cover_letter_cleaned = cover_letter if cover_letter else None

        sql_store_job_application = text("""
            INSERT INTO jobapplication (job_id, applicant_id, application_date, status, resume_file, cover_letter)
            VALUES (:job_id, :applicant_id, :application_date, :status, :resume_file, :cover_letter)
        """)
        db.session.execute(sql_store_job_application, {
            'job_id': job_id, 'applicant_id': applicant_id, 'application_date': datetime.utcnow(),
            'status': 'Pending', 'resume_file': resume_db_path, 'cover_letter': cover_letter_cleaned
        })

        sql_increment_no_jobapplication = text("UPDATE job SET no_of_applicants = no_of_applicants + 1 WHERE job_id = :job_id")
        db.session.execute(sql_increment_no_jobapplication, {'job_id': job_id})
        
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        if resume_filepath and os.path.exists(resume_filepath):
            os.remove(resume_filepath)
        print(f'Server error occurred: {e}')
        raise e

def find_job(job_id):
    """Finds a single job and checks if the current user has applied."""
    try:
        user_id = current_user.user_id if current_user.is_authenticated and current_user.user_type.value == 'A' else None

        sql_find_job = text("""
            SELECT j.*, e.business_title, e.business_description, e.business_website, e.position_title,
                   u.profile_picture, u.first_name, u.last_name, u.email, u.phone_number,
                   jt.name AS employment_type_name,
                   (SELECT status 
                    FROM jobapplication 
                    WHERE applicant_id = :user_id AND job_id = j.job_id 
                    ORDER BY application_date DESC LIMIT 1) AS application_status,
                   (SELECT status_change_date 
                    FROM jobapplication 
                    WHERE applicant_id = :user_id AND job_id = j.job_id 
                    ORDER BY application_date DESC LIMIT 1) AS application_status_change_date
            FROM job j
            JOIN employer e ON j.employer_id = e.user_id
            JOIN user u ON j.employer_id = u.user_id
            JOIN jobtype jt ON j.employment_type = jt.job_type_id
            WHERE j.job_id = :jobid
        """)
        job_row = db.session.execute(sql_find_job, {'jobid': job_id, 'user_id': user_id}).mappings().fetchone()

        if not job_row:
            return None
        
        job_dict = dict(job_row)
        
        # Logic moved from is_job_applied
        is_applied = False
        if user_id is None:
            is_applied = False
        elif job_dict['application_status'] is None:
            is_applied = False
        elif job_dict['application_status'] != 'Rejected':
            is_applied = True
        else: # Status is 'Rejected'
            if not job_dict['application_status_change_date']:
                is_applied = True # Cannot determine timeline, block re-application
            else:
                # Check for re-open event
                sql_check_reopen = text("""
                    SELECT 1 FROM jobaudit
                    WHERE job_id = :jobid
                    AND status = 'Open'
                    AND action = 'NEW_STATUS_UPDATE'
                    AND date_audit > :rejection_date
                    LIMIT 1
                """)
                reopen_event = db.session.execute(sql_check_reopen, {
                    'jobid': job_id,
                    'rejection_date': job_dict['application_status_change_date']
                }).fetchone()
                # If a reopen_event exists, it means they are eligible to apply again.
                is_applied = not bool(reopen_event)

        job_dict['is_applied'] = is_applied
        return job_dict
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

# --- Helper/Existing Functions with Added Error Handling ---

def is_job_applied(job_id):
    """
    Checks if the current applicant has an active application for a job.
    Allows re-application if the previous application was 'Rejected' and the job has since been re-opened.
    """
    try:
        if not (current_user.is_authenticated and current_user.user_type.value == 'A'):
            return False

        # Find the most recent application for this job by the user
        sql_get_application = text("""
            SELECT status, status_change_date
            FROM jobapplication
            WHERE applicant_id = :uid AND job_id = :jobid
            ORDER BY application_date DESC
            LIMIT 1
        """)
        application = db.session.execute(sql_get_application, {'uid': current_user.user_id, 'jobid': job_id}).mappings().first()

        # If no application exists, they can apply
        if not application:
            return False

        # If the application was not rejected, they cannot re-apply
        if application['status'] != 'Rejected':
            return True

        # If it was rejected, check if the job has been re-opened since the rejection
        # A null status_change_date means we can't verify the timeline, so we block re-application
        if not application['status_change_date']:
            return True

        # Check the audit log for a re-opening event after the rejection date
        sql_check_reopen = text("""
            SELECT 1 FROM jobaudit
            WHERE job_id = :jobid
            AND status = 'Open'
            AND action = 'NEW_STATUS_UPDATE'
            AND date_audit > :rejection_date
            LIMIT 1
        """)
        reopen_event = db.session.execute(sql_check_reopen, {
            'jobid': job_id,
            'rejection_date': application['status_change_date']
        }).fetchone()

        # If a reopen_event exists, it means they are eligible to apply again.
        # So, we return False (is_applied = False).
        if reopen_event:
            return False
        
        # Otherwise, they have an active ('Rejected') application and cannot re-apply
        return True

    except Exception as e:
        print(f'Server error occurred: {e}')
        # In case of error, fail safely by preventing re-application
        raise e

def fetch_jobs(status):
    """Fetches all jobs of a given status."""
    try:
        sql_list_all_opened_jobs = text("""
            SELECT j.*, e.business_title, u.first_name, u.last_name, jt.name AS employment_type_name
            FROM job j
            JOIN employer e ON j.employer_id = e.user_id
            JOIN user u ON j.employer_id = u.user_id
            JOIN jobtype jt ON j.employment_type = jt.job_type_id
            WHERE j.status = :status
            ORDER BY j.date_posted DESC
        """)
        result = db.session.execute(sql_list_all_opened_jobs, {'status': status})
        return [dict(row) for row in result.mappings().all()]
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

def get_all_job_types():
    """Fetches all available job types."""
    try:
        sql_get_all_job_type = text('SELECT * FROM jobtype')
        result = db.session.execute(sql_get_all_job_type)
        return [dict(row) for row in result.mappings().all()]
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e
