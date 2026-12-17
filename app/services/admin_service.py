from sqlalchemy import text
from app import db
import math

class AdminInputError(Exception):
    pass

def get_audit_trail_data(search_query=None, limit=10, offset=0):
    """Fetches paginated and searchable data from the userstatusaudit table."""
    try:
        params = {'limit': limit, 'offset': offset}
        sql = """
            SELECT 
                usa.user_status_audit_id,
                usa.full_name,
                usa.email,
                usa.user_type,
                usa.date_registered,
                usa.updated_status,
                a.username AS updated_by,
                usa.date_audited
            FROM userstatusaudit usa
            JOIN admin a ON usa.updated_by = a.admin_id
        """
        if search_query:
            sql += " WHERE (usa.full_name LIKE :search OR usa.email LIKE :search)"
            params['search'] = f'%{search_query}%'
        
        sql += " ORDER BY usa.date_audited DESC LIMIT :limit OFFSET :offset"
        
        result = db.session.execute(text(sql), params).mappings().all()
        return result
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

def get_audit_trail_count(search_query=None):
    """Fetches the total count of audit trail records for pagination."""
    try:
        params = {}
        sql = "SELECT COUNT(*) FROM userstatusaudit usa"
        if search_query:
            sql += " WHERE (usa.full_name LIKE :search OR usa.email LIKE :search)"
            params['search'] = f'%{search_query}%'
        
        result = db.session.execute(text(sql), params).scalar()
        return result
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

def get_dashboard_data(params):
    """
    Consolidates all data fetching and processing for the admin dashboard.
    """
    try:
        # Extract params with defaults for all sections
        active_tab = params.get('tab', 'applicants').lower() # For User Mngmt
        active_pending_tab = params.get('pending_tab', 'applicants').lower() # For Pending
        search_query = params.get('search')
        per_page = 5
        page = params.get('page', 1)
        pending_page = params.get('pending_page', 1)
        audit_page = params.get('audit_page', 1)
        start_date = params.get('start_date')
        end_date = params.get('end_date')

        # --- Fetch all data sets ---
        # 1. Stats
        total_users = get_all_users()
        total_applicants = get_all_users('A')
        total_employers = get_all_users('E')
        pending_users_count = get_all_users(status='Pending')

        # 2. Unpending Users (for User Management table)
        offset = (page - 1) * per_page
        unpending_users_data = get_unpending_users(active_tab, start_date, end_date, search_query, per_page, offset)
        unpending_users = [dict(row) for row in unpending_users_data]
        for user in unpending_users:
            if 'date_registered' in user and user['date_registered']:
                user['date_registered'] = user['date_registered'].isoformat()
        
        user_type_unpending = 'A' if active_tab == 'applicants' else 'E'
        total_unpending_records = get_user_count(user_type_unpending, ['Verified', 'Rejected'], search_query)
        total_unpending_pages = math.ceil(total_unpending_records / per_page) if total_unpending_records > 0 else 1
        
        # 3. Pending Users
        pending_offset = (pending_page - 1) * per_page
        pending_users_data = get_pending_users(active_pending_tab, per_page, pending_offset)
        pending_users = [dict(row) for row in pending_users_data]
        for user in pending_users:
            if 'date_registered' in user and user['date_registered']:
                user['date_registered'] = user['date_registered'].isoformat()

        user_type_pending = 'A' if active_pending_tab == 'applicants' else 'E'
        total_pending = get_user_count(user_type_pending, 'Pending')
        total_pending_pages = math.ceil(total_pending / per_page) if total_pending > 0 else 1

        # 4. Audit Trail
        audit_offset = (audit_page - 1) * per_page
        audit_logs = get_audit_trail_data(search_query, per_page, audit_offset)
        total_audits = get_audit_trail_count(search_query)
        total_audit_pages = math.ceil(total_audits / per_page) if total_audits > 0 else 1
        
        processed_logs = []
        for log in audit_logs:
            log_dict = dict(log)
            if 'date_registered' in log_dict and log_dict['date_registered']:
                log_dict['date_registered'] = log_dict['date_registered'].isoformat()
            if 'date_audited' in log_dict and log_dict['date_audited']:
                log_dict['date_audited'] = log_dict['date_audited'].isoformat()
            processed_logs.append(log_dict)

        # Assemble the final data structure
        return {
            'stats': {
                'totalUsers': total_users,
                'totalApplicants': total_applicants,
                'totalEmployers': total_employers,
                'pendingCount': pending_users_count
            },
            'unpending': {
                'users': unpending_users,
                'currentPage': page,
                'totalPages': total_unpending_pages
            },
            'pending': {
                'users': pending_users,
                'currentPage': pending_page,
                'totalPages': total_pending_pages
            },
            'auditTrail': {
                'logs': processed_logs,
                'currentPage': audit_page,
                'totalPages': total_audit_pages
            }
        }
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

def process_user_approval(user_id, action, admin_id):
    """
    Processes a user approval action ('Verified', 'Rejected', etc.)
    and creates an audit log record using raw SQL.
    """
    try:
        sql = text('CALL process_user_approval(:user_id, :action, :admin_id)')
        db.session.execute(sql, {
            'user_id': user_id,
            'action': action,
            'admin_id': admin_id
        })
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f'Server error occurred: {e}')
        raise e

def get_user_count(user_type, status_list, search_query=None):
    try:
        query_str = 'SELECT COUNT(user_id) FROM user WHERE user_type = :user_type'
        params = {'user_type': user_type}

        if isinstance(status_list, list):
            query_str += ' AND status IN :status_list '
            params['status_list'] = tuple(status_list)
        else:
            query_str += ' AND status = :status '
            params['status'] = status_list

        if search_query:
            query_str += " AND (CONCAT_WS(' ', first_name, middle_name, last_name) LIKE :search OR email LIKE :search)"
            params['search'] = f'%{search_query}%'

        result = db.session.execute(text(query_str), params).scalar()
        return result
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

def get_unpending_users(active_tab, start_date, end_date, search_query=None, limit=10, offset=0):
    try:
        sql_get_users = ""
        params = {'limit': limit, 'offset': offset}

        if active_tab == 'applicants':
            sql_get_users = """
                SELECT user_id, CONCAT_WS(' ', first_name, middle_name, last_name) AS full_name, email, phone_number, verification_doc, date_registered, status
                FROM user
                WHERE user_type = 'A' AND status IN ('Verified', 'Rejected')
            """
        elif active_tab == 'employers':
            sql_get_users = """
                SELECT u.user_id, CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name) AS full_name, u.email, u.phone_number, verification_doc, e.business_title, e.business_description, e.business_website, e.year_founded, e.position_title, u.date_registered, u.status
                FROM user u JOIN employer e ON u.user_id = e.user_id
                WHERE user_type = 'E' AND status IN ('Verified', 'Rejected')
            """

        if start_date:
            sql_get_users += ' AND date_registered >= :start_date '
            params['start_date'] = start_date
        
        if end_date:
            sql_get_users += ' AND date_registered <= :end_date '
            params['end_date'] = end_date

        if search_query:
            sql_get_users += " AND (CONCAT_WS(' ', first_name, middle_name, last_name) LIKE :search OR email LIKE :search) "
            params['search'] = f'%{search_query}%'
            
        sql_get_users += ' ORDER BY date_registered DESC LIMIT :limit OFFSET :offset '

        result = db.session.execute(text(sql_get_users), params).mappings().all()
        return result
    
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e

def get_pending_users(active_pending_tab, limit=10, offset=0):
    try:
        sql_get_users = ""
        params = {'limit': limit, 'offset': offset}

        if active_pending_tab == 'applicants':
            sql_get_users = """
                SELECT user_id, CONCAT_WS(' ', first_name, middle_name, last_name) AS full_name, email, phone_number, verification_doc, date_registered, status
                FROM user
                WHERE user_type = 'A' AND status = 'Pending'
            """
        elif active_pending_tab == 'employers':
            sql_get_users = """
                SELECT u.user_id, CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name) AS full_name, u.email, u.phone_number, verification_doc, e.business_title, e.business_description, e.business_website, e.year_founded, e.position_title, u.date_registered, u.status
                FROM user u JOIN employer e ON u.user_id = e.user_id
                WHERE u.user_type = 'E' AND status = 'Pending'
            """

        sql_get_users += ' ORDER BY date_registered DESC LIMIT :limit OFFSET :offset '

        result = db.session.execute(text(sql_get_users), params).mappings().all()
        return result
    
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e
    
def get_all_users(user_type=None, status=None):
    try:
        params = {}
        sql_get_all_users = 'SELECT COUNT(user_id) FROM user'

        if user_type:
            sql_get_all_users += ' WHERE user_type = :user_type '
            params['user_type'] = user_type

        if status:
            if user_type:
                sql_get_all_users += ' AND status = :status '
            else:
                sql_get_all_users += ' WHERE status = :status '
            params['status'] = status
             
        result = db.session.execute(text(sql_get_all_users), params).scalar()
        return result
        
    except Exception as e:
        print(f'Server error occurred: {e}')
        raise e
