// The scheme the mobile app registers: single sign-on returns to it, so changing it breaks sign-in
// in installed apps.
export const mobileAppScheme = "hako";
export const mobileAppOrigin = `${mobileAppScheme}://`;
