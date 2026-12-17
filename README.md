# JobHunt: A Full-Stack Job Board Web App

JobHunt App is a lightweight, full-featured job board application built with a Flask backend and a React frontend. It allows users to post job listings, apply to jobs with resumes and cover letters, manage user profiles, and handle authentication. The app is designed for easy local development and can be extended for production deployment.

## Prerequisites

- **Python**: 3.8 or higher
- **Node.js**: 16.0 or higher (for the React frontend)
- **Database**: MySQL 8.0+

## Installation and Setup

Follow these steps to set up and run the app locally for development. You will need two separate terminals: one for the backend server and one for the frontend server.

### 1. Clone the Repository

```bash
git clone https://github.com/jinmuwoonz/JobHunt-A-Simple-Job-Board-Web-App.git
cd JobHunt-A-Simple-Job-Board-Web-App
```

Or if you want to clone a specific branch

```bash
git clone --branch <branch-name> --single-branch https://github.com/jinmuwoonz/JobHunt-A-Simple-Job-Board-Web-App.git
cd JobHunt-A-Simple-Job-Board-Web-App
```

---

### 2. Backend Setup (Flask)

**a. Create and Activate a Python Virtual Environment**

This isolates the project's Python dependencies.

- **Windows (PowerShell):**

  Note: Use 'py' if python doesn't work.

  ```powershell
  python -m venv venv
  Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass # optional if an error happens after executing '.\venv\Scripts\Activate.ps1'
  .\venv\Scripts\Activate.ps1
  ```

- **macOS / Linux:**

  ```bash
  python3 -m venv venv
  source venv/bin/activate
  ```

After activation, your command prompt should be prefixed with `(venv)`.

**b. Install Python Dependencies**

From the project root directory, run:

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

**c. Configure the Environment and Database**

First, create a local environment file by copying the example:

```bash
# For Windows
copy .env.example .env

# For macOS/Linux
cp .env.example .env
```

Make sure the database name and your MySQL credentials in the `.env` (DATABASE_URL) file match your setup.

Next, log in to your MySQL server and create the database:

```sql
CREATE DATABASE jobhunt_db;
```

**d. Apply Database Migrations**

With your virtual environment active, run the following command to set up all the necessary database tables:

```bash
flask db upgrade
```

This command applies all existing migrations. You do not need to run `flask db init` or `flask db migrate` for the initial setup.

---

**e. Run Initial SQL Script**

After creating the database and applying migrations, you need to run the `jobhunt_triggers_storedproc_script.sql` file inside the `app/sql_script` folder to set up the necessary database triggers and stored procedures.

You can do this using the MySQL command-line tool:

```bash
# Make sure you are in the project root directory
mysql -u your_username -p jobhunt_db < jobhunt_triggers_storedproc_script.sql
```

> **Note:** Replace `your_username` with your actual MySQL username. You will be prompted to enter your password.

Alternatively, you can open the `jobhunt_triggers_storedproc_script.sql` file in a database management tool (like MySQL Workbench), make sure you have selected the `jobhunt_db` schema, and execute the entire script.

### 3. Frontend Setup (React)

**a. Navigate to the Client Directory**

In a **new terminal**, navigate to the `client` folder from the project root:

```bash
cd client
```

**b. Install Node.js Dependencies**

Run `npm install` to download all the required packages for the React application:

```bash
npm install
```

This will create a `node_modules` directory inside the `client` folder.

---

## Running the Application for Development

You need to run both the backend and frontend servers simultaneously.

**1. Run the Backend Server (Flask)**

In your first terminal (with the Python `venv` activated), start the Flask server from the project root:

Note: Use 'py' if python doesn't work.

```bash
python run.py
```

Or

```bash
flask run
```

The backend API will be running at `http://127.0.0.1:5000`.

**2. Run the Frontend Server (React)**

In your second terminal (the one inside the `client` directory), start the React development server:

```bash
npm start
```

The React application will automatically open in your browser at `http://localhost:3000`. The app is configured to proxy API requests to your backend server.

## Usage

- **Register / Login**: Create an account as a job seeker or employer.
- **Post a Job (Employers)**: Go to dashboard > Post Job. Fill details and submit.
- **Browse / Apply (Seekers)**: Search jobs, view details, upload resume/cover letter to apply.
- **Manage Applications**: View status in dashboard.
- **Profile**: Update info under `/profile/`.

File uploads are validated (size < 5MB, allowed types: PDF, DOCX). Uploaded files are stored in `uploads/` subfolders.
