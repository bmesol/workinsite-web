// import { useInputValidate } from "@/shared/features/auth/components/InputValidate/useInputValidate";
// import { useUserService } from "@/shared/features/users/services/UserService";
// import { AuthHelper } from "@/shared/features/auth/helpers/AuthHelper";
// import { toast } from "sonner";
// import { useState } from "react";

// const useUserProfile = () => {
//   const userService = useUserService();
//   const user = AuthHelper.getUserProfile()!;

//   const [name, setName] = useState(user.name);
//   const [phoneNumber, setPhoneNumber] = useState("");
//   const [isActive, setIsActive] = useState(true);
//   const [notes, setNotes] = useState("");

//   const { error, validate } = useInputValidate({ name, phoneNumber });

//   let isDisabled = false;
//   if (user.role.name === "Supervisor") isDisabled = true;

//   const handleSubmission = async () => {
//     if (validate()) {
//       const userData = { name, phone: phoneNumber, note: notes };
//       try {
//         await userService.updateProfile(userData);
//         const updatedProfile = await userService.getProfile();
//         AuthHelper.setUserProfile(updatedProfile);
//         window.location.reload();
//       } catch (err: any) {
//         const messages = err?.response?.data || [];
//         messages.map((i: any) =>
//           toast.error(i.message)
//         );
//       }
//     }
//   };

//   return {
//     name, setName,
//     phoneNumber, setPhoneNumber,
//     error, isActive, setIsActive,
//     notes, setNotes,
//     user, handleSubmission, isDisabled,
//   };
// };

// export { useUserProfile };

import { useInputValidate } from "@/shared/features/auth/components/InputValidate/useInputValidate";
import { createUserService } from "@/shared/features/users/services/UserService";
import { AuthHelper } from "@/shared/features/auth/helpers/AuthHelper";
import { toast } from "sonner";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROLE_IDS } from "@/shared/features/rolesandrights/DTOs/DTOs";
import { useUnsavedChangesGuard } from "@/shared/hooks/useUnsavedChangesGuard";

const useUserProfile = () => {
  const userService = createUserService();
  const navigate = useNavigate();
  const user = AuthHelper.getUserProfile()!;

  const [name, setName] = useState(user.name);
  const [phoneNumber, setPhoneNumber] = useState(user.phone || "");
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState(user.note || "");
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);

  const { error, validate } = useInputValidate({ name, phoneNumber });

  let isDisabled = false;
  if (user.role.name === "Supervisor") isDisabled = true;

  // user is re-read from localStorage on every render; it always holds the
  // last-saved values, so comparing against it detects in-flight edits.
  const hasUnsavedChanges = () =>
    name !== user.name ||
    phoneNumber !== (user.phone || "") ||
    notes !== (user.note || "");

  useUnsavedChangesGuard(hasUnsavedChanges, () => setShowUnsavedDialog(true));

  const handleSubmission = async () => {
    if (validate()) {
      const userData = { name, phone: phoneNumber, note: notes };
      try {
        await userService.updateProfile(userData);
        const updatedProfile = await userService.getProfile();
        AuthHelper.setUserProfile(updatedProfile);
        window.dispatchEvent(new CustomEvent("userProfileUpdated"));
        if (updatedProfile.role.id === ROLE_IDS.SUPERVISOR) {
          navigate("/dashboard");
        } else {
          navigate("/engineer-dashboard");
        }
      } catch (err: any) {
        toast.error(err.message || "Failed to update profile");
      }
    }
  };

  const handleBackPress = () => {
    if (hasUnsavedChanges()) {
      setShowUnsavedDialog(true);
    } else {
      navigate("/sitelist");
    }
  };

  const handleKeepEditing = () => setShowUnsavedDialog(false);

  const handleDiscardChanges = () => {
    setShowUnsavedDialog(false);
    navigate("/sitelist");
  };

  const handleSaveFromDialog = async () => {
    setShowUnsavedDialog(false);
    await handleSubmission();
  };

  return {
    name, setName,
    phoneNumber, setPhoneNumber,
    error, isActive, setIsActive,
    notes, setNotes,
    user, handleSubmission, isDisabled,
    showUnsavedDialog,
    handleBackPress,
    handleKeepEditing,
    handleDiscardChanges,
    handleSaveFromDialog,
  };
};

export { useUserProfile };
