import { create } from "zustand";
import { authSlice } from "./slices/auth-slice";
import type { IAuthState } from "./slices/auth-slice";
import { persist } from "zustand/middleware";
import { tokenSlice, type ITokenState } from "./slices/token-slice";
import { userSlice, type IUserSlice } from "./slices/user-slice";

type IAppState = IAuthState & ITokenState & IUserSlice

export const userAppStore = create<IAppState>()(
    persist(
        (set, get, store) => ({
            ...authSlice(set, get, store),
            ...tokenSlice(set, get, store) ,
            ...userSlice(set , get ,store)
        })  , 
        {
            name: "auth-storage",
            version: 1,
            migrate: () => ({
                isAuthenticated: false,
                accessToken: undefined,
                user_id: "",
            }),
            partialize: () => ({
                isAuthenticated: false,
                accessToken: undefined,
                user_id: "",
            }),
        }
    )
)