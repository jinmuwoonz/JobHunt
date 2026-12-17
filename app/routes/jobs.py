from flask import Blueprint, request, jsonify
from flask_login import current_user, login_required
from app.decorators import employer_required, applicant_required, verified_required
from app.services.jobs_service import (
    fetch_jobs, find_job, get_all_job_types, 
    store_job_application, create_job, update_job, job_delete,
    is_job_applied,
    JobServiceError
)

jobs_bp = Blueprint('jobs_bp', __name__, url_prefix='/api/jobs')

@jobs_bp.route('/', methods=['GET'])
def explore_jobs():
    """Fetches all open jobs by calling the jobs service."""
    try:
        jobs = fetch_jobs('Open')
        return jsonify(jobs), 200
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@jobs_bp.route('/<int:job_id>', methods=['GET'])
def job_detail(job_id):
    """Fetches details for a single job, including application status."""
    try:
        job = find_job(job_id)
        if not job:
            return jsonify({'message': 'Job not found'}), 404
        return jsonify(job), 200
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@jobs_bp.route('/<int:job_id>/apply', methods=['POST'])
@login_required
@applicant_required
@verified_required
def apply_job(job_id):
    """Handles a job application by calling the application service."""
    try:
        # Check if the user is eligible to apply or re-apply
        if is_job_applied(job_id):
            return jsonify({'message': 'You have already applied for this job and are not eligible to re-apply at this time.'}), 409 # 409 Conflict

        if 'resume' not in request.files:
            return jsonify({'message': 'No resume file provided'}), 400
        
        resume = request.files['resume']
        cover_letter = request.form.get('cover_letter')

        store_job_application(job_id, current_user.user_id, resume, cover_letter)
        return jsonify({'message': 'Applied successfully!'}), 201
    except Exception as e:
        # The service now handles rollback and file cleanup
        return jsonify({'message': 'A server error occurred.'}), 500

@jobs_bp.route('/', methods=['POST'])
@login_required
@employer_required
@verified_required
def post_job():
    """Creates a new job posting by calling the jobs service."""
    data = request.get_json()
    required_fields = ['title', 'description', 'requirements', 'location', 'employment_type', 'salary_min', 'salary_max']
    if not all(field in data for field in required_fields):
        return jsonify({'message': 'Missing required fields'}), 400

    try:
        create_job(data)
        return jsonify({'message': 'Job Posted Successfully.'}), 201
    except JobServiceError as e:
        return jsonify({'message': str(e)}), 400
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@jobs_bp.route('/<int:job_id>', methods=['PUT'])
@login_required
@employer_required
@verified_required
def edit_job(job_id):
    """Updates a job posting by calling the jobs service."""
    data = request.get_json()
    try:
        update_job(job_id, current_user.user_id, data)
        return jsonify({'message': 'Job Updated Successfully.'}), 200
    except JobServiceError as e:
        return jsonify({'message': str(e)}), 400 # Handles not found, permission denied, or validation errors
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500

@jobs_bp.route('/<int:job_id>', methods=['DELETE'])
@login_required
@employer_required
@verified_required
def delete_job(job_id):
    """Deletes a job posting and its associated resume files by calling the jobs service."""
    try:
        # The job_delete service function now correctly handles both DB records and file cleanup.
        job_delete(job_id, current_user.user_id)
        return jsonify({'message': 'Job deleted successfully.'}), 200
    except JobServiceError as e:
        return jsonify({'message': str(e)}), 404 # Handles not found or permission denied
    except Exception as e:
        return jsonify({'message': f'A server error occurred: {str(e)}'}), 500

@jobs_bp.route('/types', methods=['GET'])
def job_types():
    """Fetches all available job types from the service."""
    try:
        types_list = get_all_job_types()
        return jsonify(types_list), 200
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500