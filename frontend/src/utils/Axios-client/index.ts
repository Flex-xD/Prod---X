import { userAppStore } from "@/store";
import axios from "axios";

let refreshInFlight: Promise<string> | null = null;

export const refreshAccessToken = (): Promise<string> => {
    if (!refreshInFlight) {
        refreshInFlight = axios.get(
            `${import.meta.env.VITE_BASE_URL}/auth/access-token`,
            { withCredentials: true }
        ).then((response) => {
            const accessToken = response.data?.data?.accessToken;
            if (typeof accessToken !== "string" || !accessToken) {
                throw new Error("Refresh response did not contain an access token");
            }
            userAppStore.getState().setAccessToken(accessToken);
            userAppStore.getState().setIsAuthenticated(true);
            return accessToken;
        }).finally(() => {
            refreshInFlight = null;
        });
    }

    return refreshInFlight;
};

const apiClient = axios.create({
    baseURL: import.meta.env.VITE_BASE_URL,
    withCredentials: true
})

apiClient.interceptors.request.use((config) => {
    const accessToken = userAppStore.getState().accessToken;
    console.log("Checking for the access-token");
    if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
})

apiClient.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        if (!originalRequest || originalRequest.url?.includes("/auth/access-token")) {
            return Promise.reject(error);
        }
        const authorization = originalRequest.headers?.Authorization
            ?? originalRequest.headers?.authorization;
        const isLoginRequest = /\/auth\/(?:login|register|google-auth)(?:[/?#]|$)/i
            .test(originalRequest.url ?? "");

        if (error.response?.status === 401 && authorization && !isLoginRequest && !originalRequest._retry) {
            originalRequest._retry = true;
            try {
                const newAccessToken = await refreshAccessToken();

                originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

                return apiClient(originalRequest);

            } catch (refreshError) {
                const store = userAppStore.getState();
                store.clearAccessToken();
                store.setIsAuthenticated(false);
                store.setUserId("");
                window.location.href = "/auth";

                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);
export default apiClient;