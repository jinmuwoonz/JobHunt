from datetime import datetime
from flask_login import current_user
from flask import current_app
from app import db
from sqlalchemy import text
import json
import os

# --- Custom Exceptions for Service Layer ---

class PermissionDeniedError(Exception):
    """Raised when a user is not authorized to perform an action."""
    pass

class ValidationError(Exception):
    """Raised for validation errors, e.g., resource not found or invalid state."""
    pass

# --- Refactored Service Functions ---

def get_applicants_for_job(job_id, employer_id):
    """
    Performs security check and fetches processed applicant data for a given job.
    Returns a tuple of (job_details, processed_applications).
    """
    # 1. Security check and get job details
    job_details = get_job_details_for_employer(job_id, employer_id)
    if not job_details:
        raise ValidationError('Job not found or you do not have permission to view it.')

    # 2. Get raw applicant data
    applications_raw = get_applicants(job_id)

    # 3. Process the data
    processed_apps = []
    for app in applications_raw:
        app_dict = dict(app)
        app_dict['full_name'] = ' '.join(filter(None, [app.first_name, app.middle_name, app.last_name]))
        
        for key in ['skills', 'education', 'experiences']:
            if key in app_dict and isinstance(app_dict[key], str):
                try:
                    app_dict[key] = json.loads(app_dict[key])
                except (json.JSONDecodeError, TypeError):
                    pass
        processed_apps.append(app_dict)

    return job_details, processed_apps

def update_applicant_status(application_id, new_status, employer_id, reason=None):
    """
    Performs security checks and updates the status of a single job application.
    """
    try:
        # 1. Security check and status check query
        query = text("""
            SELECT j.employer_id, ja.status
            FROM jobapplication ja
            JOIN job j ON ja.job_id = j.job_id
            WHERE ja.application_id = :app_id
        """)
        result = db.session.execute(query, {'app_id': application_id}).mappings().first()

        if not result:
            raise ValidationError('Application not found.')

        if result['employer_id'] != employer_id:
            raise PermissionDeniedError('You do not have permission to update this application.')

        if result['status'] == 'Withdrawn':
            raise ValidationError('Cannot change the status of a withdrawn application.')

        # 2. Update logic
        status_change_time = datetime.utcnow()
        if new_status == 'Rejected' and reason:
            sql_update = text("""
                UPDATE jobapplication
                SET status = :new_status, reason = :reason, status_change_date = :status_change_date
                WHERE application_id = :application_id
            """)
            params = {
                'new_status': new_status, 
                'reason': reason, 
                'application_id': application_id,
                'status_change_date': status_change_time
            }
        else:
            sql_update = text("""
                UPDATE jobapplication
                SET status = :new_status, reason = NULL, status_change_date = :status_change_date
                WHERE application_id = :application_id
            """)
            params = {
                'new_status': new_status, 
                'application_id': application_id,
                'status_change_date': status_change_time
            }
        
        db.session.execute(sql_update, params)
        db.session.commit()

    except (ValidationError, PermissionDeniedError):
        db.session.rollback()
        raise
    except Exception as e:
        db.session.rollback()
        print(f'Server error occurred: {e}')
        raise

def delete_application_by_employer(application_id, employer_id):
    """
    Performs security check and soft or hard deletes a job application.
    If the applicant has also deleted it, it's deleted permanently.
    """
    try:
        # 1. Security check and get application details
        query = text("""
            SELECT j.employer_id, ja.is_deleted_by_applicant, ja.resume_file
            FROM jobapplication ja
            JOIN job j ON ja.job_id = j.job_id
            WHERE ja.application_id = :app_id
        """)
        app_data = db.session.execute(query, {'app_id': application_id}).mappings().first()

        if not app_data:
            raise ValidationError('Application not found.')

        if app_data['employer_id'] != employer_id:
            raise PermissionDeniedError('You do not have permission to delete this application.')

        # 2. Decide between hard and soft delete
        if app_data['is_deleted_by_applicant']:
            # Hard delete
            # a. Delete resume file
            if app_data['resume_file']:
                # Construct absolute path from relative path stored in DB
                resume_path = os.path.join(current_app.root_path, 'static', app_data['resume_file'])
                if os.path.exists(resume_path):
                    os.remove(resume_path)

            # b. Delete application record from DB
            sql_hard_delete = text("DELETE FROM jobapplication WHERE application_id = :application_id")
            db.session.execute(sql_hard_delete, {'application_id': application_id})

        else:
            # Soft delete
            sql_soft_delete = text("""
                UPDATE jobapplication
                SET is_deleted_by_employer = 1
                WHERE application_id = :application_id
            """)
            db.session.execute(sql_soft_delete, {'application_id': application_id})
        
        db.session.commit()

    except (ValidationError, PermissionDeniedError):
        db.session.rollback()
        raise
    except Exception as e:
        db.session.rollback()
        print(f'Server error occurred: {e}')
        raise

# --- Existing Unchanged Functions ---

def get_job_posted():
    try:
        sql = text("""
            SELECT
                j.*,
                jt.name as employment_type_name
            FROM job j
            JOIN jobtype jt ON j.employment_type = jt.job_type_id
            WHERE j.employer_id = :employer_id
            ORDER BY j.date_posted DESC
        """)
        result = db.session.execute(sql, {'employer_id': current_user.user_id}).mappings().all()
        return result
    except Exception as e:
        print(f'Server error occured: {e}')
        raise e

def get_applicants(job_id):
    try:
        sql = text("""
            SELECT
                u.user_id, u.first_name, u.middle_name, u.last_name, u.email, u.phone_number, u.profile_picture,
                ja.application_id, ja.application_date, ja.status, ja.status_change_date, ja.reason, ja.resume_file, ja.cover_letter,
                a.about, a.skills, a.education, a.experiences
            FROM jobapplication ja
            JOIN user u ON ja.applicant_id = u.user_id
            LEFT JOIN applicant a ON u.user_id = a.user_id
            WHERE ja.job_id = :job_id AND is_deleted_by_employer = 0
            ORDER BY ja.application_date DESC
        """)
        result = db.session.execute(sql, {'job_id': job_id}).mappings().all()
        return result
    except Exception as e:
        print(f'Server error occured: {e}')
        raise e

def get_employer_dashboard_stats(employer_id):
    try:
        params = {'employer_id': employer_id}
        sql = text("""
            SELECT
                (SELECT COUNT(*) FROM job WHERE employer_id = :employer_id) AS total_jobs,
                (SELECT COUNT(*) FROM job WHERE employer_id = :employer_id AND status = 'Open') AS active_jobs,
                (SELECT COUNT(ja.application_id) FROM jobapplication ja JOIN job j ON ja.job_id = j.job_id WHERE j.employer_id = :employer_id) AS total_applications,
                (SELECT COUNT(ja.application_id) FROM jobapplication ja JOIN job j ON ja.job_id = j.job_id WHERE j.employer_id = :employer_id AND ja.status = 'Pending') AS pending_applications
        """)
        stats = db.session.execute(sql, params).mappings().first()
        return {
            'total_jobs': stats['total_jobs'] or 0,
            'active_jobs': stats['active_jobs'] or 0,
            'total_applications': stats['total_applications'] or 0,
            'pending_applications': stats['pending_applications'] or 0,
        }
    except Exception as e:
        print(f'Server error occured: {e}')
        raise e

def get_job_details_for_employer(job_id, employer_id):
    try:
        sql = text("""
            SELECT j.*, jt.name as employment_type_name
            FROM job j
            JOIN jobtype jt ON j.employment_type = jt.job_type_id
            WHERE j.job_id = :job_id AND j.employer_id = :employer_id
        """)
        result = db.session.execute(sql, {'job_id': job_id, 'employer_id': employer_id}).mappings().first()
        return result
    except Exception as e:
        print(f'Server error occured: {e}')
        raise e

def get_recent_applications(employer_id, limit=5):
    """Fetches the most recent applications for an employer's jobs."""
    try:
        sql = text("""
            SELECT
                ja.application_id,
                ja.application_date,
                j.job_id,
                j.title AS job_title,
                u.user_id AS applicant_user_id,
                CONCAT(u.first_name, ' ', u.last_name) AS applicant_name,
                u.profile_picture
            FROM jobapplication ja
            JOIN job j ON ja.job_id = j.job_id
            JOIN user u ON ja.applicant_id = u.user_id
            WHERE j.employer_id = :employer_id AND ja.is_deleted_by_employer = 0
            ORDER BY ja.application_date DESC
            LIMIT :limit
        """)
        result = db.session.execute(sql, {'employer_id': employer_id, 'limit': limit}).mappings().all()
        return [dict(row) for row in result]
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

def get_recent_active_jobs(employer_id, limit=5):
    """Fetches the most recent active jobs for an employer."""
    try:
        sql = text("""
            SELECT
                job_id,
                title,
                date_posted,
                no_of_applicants
            FROM job
            WHERE employer_id = :employer_id AND status = 'Open'
            ORDER BY date_posted DESC
            LIMIT :limit
        """)
        result = db.session.execute(sql, {'employer_id': employer_id, 'limit': limit}).mappings().all()
        return [dict(row) for row in result]
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e