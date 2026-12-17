import React from "react";

const StatusPendingPage = ({ status }) => {
  let title = "Account Status";
  let message = "Your account is currently under review.";
  let icon = "bi-clock-history";

  if (status === "Pending") {
    title = "Your Account is Pending Approval";
    message =
      "We are currently reviewing your application. Please wait for a while. Thank you for your patience.";
    icon = "bi-hourglass-split";
  } else if (status === "Rejected") {
    title = "Your Account Application Was Rejected";
    message =
      "Unfortunately, your application for an account was not approved at this time. If you believe this is an error, please contact our support team.";
    icon = "bi-x-circle";
  }

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <div className="card border-0 shadow-sm text-center p-5">
            <div className="mb-4">
              <i
                className={`bi ${icon} text-primary`}
                style={{ fontSize: "4rem" }}
              ></i>
            </div>
            <h2 className="fw-bold mb-3">{title}</h2>
            <p className="text-muted">{message}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatusPendingPage;
