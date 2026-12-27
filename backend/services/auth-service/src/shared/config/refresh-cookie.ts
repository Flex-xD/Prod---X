const sameSiteValue = (process.env.COOKIE_SAME_SITE || "lax").toLowerCase();

if (sameSiteValue !== "lax" && sameSiteValue !== "strict" && sameSiteValue !== "none") {
    throw new Error("COOKIE_SAME_SITE must be one of: lax, strict, none");
}

const sameSite = sameSiteValue as "lax" | "strict" | "none";

export const REFRESH_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || sameSite === "none",
    sameSite,
    path: "/",
    maxAge: 30 * 24 * 60 * 60 * 1000,
};
