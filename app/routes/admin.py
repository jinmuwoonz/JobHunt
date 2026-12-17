from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from app.services.admin_service import AdminInputError, get_dashboard_data, process_user_approval
from app.decorators import admin_required

admin_bp = Blueprint('admin_bp', __name__, url_prefix='/api/admin')

@admin_bp.route('/dashboard')
@login_required
@admin_required
def dashboard():
    """
    Handles the request for admin dashboard data by calling the dashboard service.
    """
    try:
        # The service layer now handles all the query parameters and data assembly.
        query_params = {
            'tab': request.args.get('tab', 'applicants').lower(),
            'pending_tab': request.args.get('pending_tab', 'applicants').lower(),
            'search': request.args.get('search'),
            'page': request.args.get('page', 1, type=int),
            'pending_page': request.args.get('pending_page', 1, type=int),
            'audit_page': request.args.get('audit_page', 1, type=int),
            'start_date': request.args.get('start_date'),
            'end_date': request.args.get('end_date')
        }
        
        dashboard_data = get_dashboard_data(query_params)
        return jsonify(dashboard_data)
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500


@admin_bp.route('/update-status', methods=['POST'])
@login_required
@admin_required
def update_status():
    """
    Handles updating a user's status by calling the approval service.
    """
    try:
        data = request.get_json()
        user_id = data.get('user_id')
        action = data.get('action')

        # Basic request validation remains in the route.
        if not user_id or not action:
            raise AdminInputError('User ID and action are required.')

        # The service function now handles all logic, including audit logging.
        # Pass the admin_id from the current_user session object.
        process_user_approval(user_id, action, current_user.admin_id)

        message = f'User {user_id} has been {action.lower()}.'
        return jsonify({'message': message}), 200

    except AdminInputError as e:
        return jsonify({'message': str(e)}), 400
    except Exception as e:
        return jsonify({'message': 'A server error occurred.'}), 500