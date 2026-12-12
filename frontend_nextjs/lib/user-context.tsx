"use client";

import { createContext, useContext } from "react";
import type { User } from "@/lib/session";

const UserContext = createContext<User | null>(null);

export function UserProvider({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}

export function useCurrentUser(): User {
  const user = useContext(UserContext);
  if (!user) {
    throw new Error("useCurrentUser must be used within <UserProvider>");
  }
  return user;
}
