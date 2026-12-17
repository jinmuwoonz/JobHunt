from app import db
from sqlalchemy import text
from flask import current_app
from datetime import datetime
import os

def get_all_my_applications(user_id):
    """
    Retrieves all job applications for a given user using raw SQL.
    """
    try:
        query = text("""
            SELECT
                ja.application_id,
                ja.application_date,
                ja.status,
                ja.is_deleted_by_applicant,
                j.job_id,
                j.title AS job_title,
                j.location,
                j.salary_range,
                jt.name AS employment_type_name,
                e.business_title AS company_name
            FROM jobapplication ja
            JOIN job j ON ja.job_id = j.job_id
            JOIN jobtype jt ON j.employment_type = jt.job_type_id
            JOIN employer e ON j.employer_id = e.user_id
            WHERE ja.applicant_id = :user_id
            ORDER BY ja.application_date DESC
        """)
        result = db.session.execute(query, {'user_id': user_id})
        return [dict(row) for row in result.mappings()]
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

def withdraw_application(application_id, user_id, reason):
    """
    Withdraws a job application using raw SQL.
    """
    try:
    # First, verify the application exists and belongs to the user
        check_query = text("SELECT applicant_id, status FROM jobapplication WHERE application_id = :app_id")
        result = db.session.execute(check_query, {'app_id': application_id}).fetchone()

        if not result:
            return {"message": "Application not found."}, 404

        # The result from a raw query is a Row object, which can be treated like a dict
        app_data = dict(result._mapping)

        if app_data['applicant_id'] != user_id:
            return {"message": "You are not authorized to withdraw this application."}, 403

        if app_data['status'] == 'Withdrawn':
            return {"message": "Application is already withdrawn."}, 400
        
        if not reason:
            return {"message": "A reason for withdrawal is required."}, 400

        # If checks pass, update the status
        update_query = text("""
            UPDATE jobapplication 
            SET status = 'Withdrawn', reason = :reason, status_change_date = :status_change_date
            WHERE application_id = :app_id
        """)
        db.session.execute(update_query, {'app_id': application_id, 'reason': reason, 'status_change_date': datetime.utcnow()})
        db.session.commit()

        return {"message": "Application withdrawn successfully."}, 200
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

def delete_application(application_id, user_id):
    """
    Soft or hard deletes a job application for the applicant.
    If the employer has also deleted it, it's deleted permanently.
    """
    try:
        # 1. Verify ownership and get application details
        check_query = text("SELECT applicant_id, status, is_deleted_by_employer, resume_file FROM jobapplication WHERE application_id = :app_id")
        app_data = db.session.execute(check_query, {'app_id': application_id}).mappings().first()

        if not app_data:
            return {"message": "Application not found."}, 404

        if app_data['applicant_id'] != user_id:
            return {"message": "You are not authorized to delete this application."}, 403

        # You can only delete applications that you have withdrawn or have been rejected
        if app_data['status'] not in ['Withdrawn', 'Rejected']:
            return {"message": "Only withdrawn or rejected applications can be deleted."}, 400

        # 2. Decide between hard and soft delete
        if app_data['is_deleted_by_employer']:
            # Hard delete
            # a. Delete resume file
            if app_data['resume_file']:
                resume_path = os.path.join(current_app.root_path, 'static', app_data['resume_file'])
                if os.path.exists(resume_path):
                    os.remove(resume_path)
            
            # b. Delete application record from DB
            sql_hard_delete = text("DELETE FROM jobapplication WHERE application_id = :application_id")
            db.session.execute(sql_hard_delete, {'application_id': application_id})
        else:
            # Soft delete
            update_query = text("""
                UPDATE jobapplication 
                SET is_deleted_by_applicant = 1 
                WHERE application_id = :app_id
            """)
            db.session.execute(update_query, {'app_id': application_id})

        db.session.commit()

        return {"message": "Application deleted successfully."}, 200
    except Exception as e:
        db.session.rollback()
        print(f'Server error occurred: {e}')
        raise e