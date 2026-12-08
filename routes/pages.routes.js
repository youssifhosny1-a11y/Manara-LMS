import express from "express";

export const pagesRouter = express.Router();

pagesRouter.get("/", (req, res) => {
 res.redirect("/home.html");
});

pagesRouter.get("/home.html", (req, res) => {
 res.sendFile("pages/home.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/course.html", (req, res) => {
 res.sendFile("pages/course.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/lesson.html", (req, res) => {
 res.sendFile("pages/lesson.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/quiz.html", (req, res) => {
 res.sendFile("pages/quiz.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/quiz-result.html", (req, res) => {
 res.sendFile("pages/quiz-result.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/my-learning.html", (req, res) => {
 res.sendFile("pages/my-learning.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/certificate.html", (req, res) => {
 res.sendFile("pages/certificate.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/checkout.html", (req, res) => {
 res.sendFile("pages/checkout.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/teaching-dashboard.html", (req, res) => {
 res.sendFile("pages/teaching-dashboard.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/course-builder.html", (req, res) => {
 res.sendFile("pages/course-builder.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/quiz-builder.html", (req, res) => {
 res.sendFile("pages/quiz-builder.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/design-system.html", (req, res) => {
 res.sendFile("pages/design-system.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/login.html", (req, res) => {
 res.sendFile("pages/login.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/register.html", (req, res) => {
 res.sendFile("pages/register.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.get("/forgot-password.html", (req, res) => {
 res.sendFile("pages/forgot-password.html", { root: import.meta.dirname + "/.." });
});

pagesRouter.use(express.static("pages"));

pagesRouter.use((req, res) => {
 res.status(404).sendFile("pages/404.html", {
 root: import.meta.dirname + "/..",
 });
});
