import { createUserService } from "../../../users/services/UserService";
import type { SupervisorListFormProps } from "./DTOs";
import type { User } from "@/shared/features/users/DTOs/User";
import { useEffect, useState } from "react";

const useSupervisorListForm = (props: SupervisorListFormProps) => {
  const { supervisorIds, setSupervisorIds } = props;
  const userService = createUserService();

  const [supervisorList, setSupervisorList] = useState<User[]>([]);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const getSupervisors = async () => {
    const supervisorsData = await Promise.all(supervisorIds.map((id) => userService.getUser(id)));
    setSupervisorList(supervisorsData);
  };

  useEffect(() => { getSupervisors(); }, [supervisorIds]);

  const requestDelete = (id: number) => setPendingDeleteId(id);
  const cancelDelete = () => setPendingDeleteId(null);
  const confirmDelete = () => {
    if (pendingDeleteId === null) return;
    setSupervisorIds(supervisorIds.filter((id) => id !== pendingDeleteId));
    setPendingDeleteId(null);
  };

  return {
    supervisorList,
    pendingDeleteId,
    requestDelete,
    cancelDelete,
    confirmDelete,
  };
};

export { useSupervisorListForm };