
function LogoutConfirmation({ onCancel, onConfirm }) {
  return (
    <div className="logout-modal-overlay">
      <div className="logout-modal">
        <h2>Confirm Logout</h2>
        <p>Are you sure you want to log out of your account?</p>

        <div className="logout-modal-actions">
          <button
            type="button"
            className="logout-cancel-button"
            onClick={onCancel}
          >
            Cancel
          </button>

          <button
            type="button"
            className="logout-confirm-button"
            onClick={onConfirm}
          >
            Confirm Logout
          </button>
        </div>
      </div>
    </div>
  );
}

export default LogoutConfirmation;
