from flask import Blueprint, request, jsonify
import json
from flask_login import login_required, current_user
from app.decorators import employer_required, verified_required
from app.services.dashboard_service import get_job_posted, get_applicants_for_job, update_applicant_status, get_employer_dashboard_stats, delete_application_by_employer, get_recent_applications, get_recent_active_jobs, ValidationError, PermissionDeniedError
from app import db
from sqlalchemy import text

dashboard_bp = Blueprint('dashboard_bp', __name__, url_prefix='/api/dashboard')

@dashboard_bp.route('/recent-applications')
@login_required
@employer_required
@verified_required
def recent_applications():
    """Returns the most recent applications for the employer."""
    try:
        applications = get_recent_applications(current_user.user_id, limit=5)
        return jsonify(applications), 200
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@dashboard_bp.route('/active-jobs')
@login_required
@employer_required
@verified_required
def active_jobs():
    """Returns the most recent active jobs for the employer."""
    try:
        jobs = get_recent_active_jobs(current_user.user_id, limit=5)
        return jsonify(jobs), 200
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@dashboard_bp.route('/stats')
@login_required
@employer_required
@verified_required
def dashboard_stats():
    """Returns key statistics for the employer's dashboard."""
    try:
        stats = get_employer_dashboard_stats(current_user.user_id)
        return jsonify(stats), 200
    
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@dashboard_bp.route('/jobs')
@login_required
@employer_required
@verified_required
def jobs_posted():
    """Returns all jobs posted by the current employer."""
    try:
        jobs = get_job_posted()
        return jsonify([dict(job) for job in jobs]), 200
    
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@dashboard_bp.route('/jobs/<int:job_id>/applicants')
@login_required
@employer_required
def view_applicants(job_id):
    """Returns all applicants for a specific job."""
    try:
        job, applications = get_applicants_for_job(job_id, current_user.user_id)
        return jsonify({
            'job': dict(job),
            'applications': applications
        }), 200
    except ValidationError as e:
        return jsonify({'message': str(e)}), 404
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500


@dashboard_bp.route('/applications/<int:application_id>/status', methods=['PUT'])
@login_required
@employer_required
def update_applicant_status_route(application_id):
    """Updates the status of a single job application."""
    data = request.get_json()
    new_status = data.get('status')
    reason = data.get('reason')

    if not new_status:
        return jsonify({'message': 'New status is required in the request body.'}), 400
    
    if new_status == 'Rejected' and not reason:
        return jsonify({'message': 'A reason is required when rejecting an applicant.'}), 400

    try:
        update_applicant_status(application_id, new_status, current_user.user_id, reason)
        return jsonify({'message': 'Applicant status updated successfully.'}), 200
    except ValidationError as e:
        return jsonify({'message': str(e)}), 400
    except PermissionDeniedError as e:
        return jsonify({'message': str(e)}), 403
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@dashboard_bp.route('/applications/<int:application_id>', methods=['DELETE'])
@login_required
@employer_required
def delete_application(application_id):
    """Soft deletes a job application."""
    try:
        delete_application_by_employer(application_id, current_user.user_id)
        return jsonify({'message': 'Application deleted successfully.'}), 200
    except ValidationError as e:
        return jsonify({'message': str(e)}), 404
    except PermissionDeniedError as e:
        return jsonify({'message': str(e)}), 403
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500