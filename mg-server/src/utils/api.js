"use strict";
const routes = require("../routes");

function registerApi(app) {
  const regs = [
    ["/api/v1/user", routes.user, "user"],
    ["/api/v1/auth", routes.auth, "auth"],
    ["/api/v1/tests", routes.test, "test"],
    ["/api/v1/groups", routes.group, "group"],
    ["/api/v1/student-groups", routes.studentGroup, "studentGroup"],
    ["/api/v1/question", routes.question, "question"],
    ["/api/v1/gallery", routes.gallery, "gallery"],
    ["/api/v1/faq", routes.faq, "faq"],
    ["/api/v1/registration", routes.registration, "registration"],
    ["/api/v1/image", routes.image, "image"],
    ["/api/v1/review", routes.review, "review"],
    ["/api/v1/profile", routes.profile, "profile"],
    ["/api/v1/contact", routes.contact, "contact"],
    ["/api/v1/admin-menu", routes.adminMenu, "adminMenu"],
    ["/api/v1/hero-settings", routes.heroSetting, "heroSetting"],
    ["/api/v1/about-settings", routes.aboutSetting, "aboutSetting"],
    ["/api/v1/site-settings", routes.siteSetting, "siteSetting"],
    ["/api/v1/program-cards", routes.programCard, "programCard"],
    ["/api/v1/admin/analytics", routes.adminAnalytics, "adminAnalytics"],
    ["/api/v1/admin/db", routes.adminDb, "adminDb"],
    ["/api/v1/security", routes.security, "security"],
  ];
  for (const [mountPath, router, name] of regs) {
    if (typeof router !== "function") {
      console.error(`[API] skipped ${name}: expected router function`);
      continue;
    }
    app.use(mountPath, router);
  }
}

module.exports = registerApi;
