//You can modify this component.

import { useUser } from "../contexts/UserContext";
import { useNavigate } from "react-router-dom";

export default function Logout() {
  const { logout } = useUser();
  const navigate = useNavigate();

  async function onConfirmLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div>
      <h3>Logout</h3>
      <button onClick={onConfirmLogout}>Confirm Logout</button>
    </div>
  );
}
