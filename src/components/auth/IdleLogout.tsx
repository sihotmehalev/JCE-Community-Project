//Lib
import { useNavigate } from "react-router";
import { signOut } from "firebase/auth";
//Config
import { auth } from "../../config/firebaseConfig";
//Hooks
import { useIdleLogout } from "../../hooks/useIdleLogout";
//Consts
import { ROUTES_STORE } from "../../consts/routes.const";
//UI
import CustomAlert from "../ui/CustomAlert";

const IDLE_WARNING_MESSAGE =
  "תתנתק בקרוב עקב חוסר פעילות. לחץ/י בכל מקום כדי להישאר מחובר/ת.";

// Owns the warning state, so showing it re-renders only this component.
export default function IdleLogout() {
  const navigate = useNavigate();

  const { showWarning, stayActive } = useIdleLogout(async () => {
    try {
      await signOut(auth);
      navigate(ROUTES_STORE.LOGIN_ROUTE, { replace: true });
    } catch (error) {
      console.error("Error signing out due to inactivity:", error);
    }
  });

  return showWarning ? (
    <CustomAlert
      message={IDLE_WARNING_MESSAGE}
      type="warning"
      onClose={stayActive}
    />
  ) : null;
}
