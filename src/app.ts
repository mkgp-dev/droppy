import "dotenv/config";
import express from "express";
import session from "express-session";
import expressLayouts from "express-ejs-layouts";
import path from "path";
import { PrismaSessionStore } from "@quixo3/prisma-session-store";
import prisma from "./config/prisma";
import passport from "./config/passport";
import authRoutes from "./routes/auth";
import folderRoutes from "./routes/folders";
import fileRoutes from "./routes/files";
import shareRoutes from "./routes/share";
import { Request, Response, NextFunction } from "express";

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(express.static(path.join(__dirname, "../public")));

app.use(session({
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24, httpOnly: true, sameSite: "lax" },
    store: new PrismaSessionStore(prisma, {
        checkPeriod: 2 * 60 * 1000,
        dbRecordIdIsSessionId: true,
        dbRecordIdFunction: undefined,
    }),
}));

app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next) => {
    res.locals.user = req.user || null;
    next();
});

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(expressLayouts);
app.set("layout", "layouts/main")

app.get("/", (req, res) => {
    if (req.isAuthenticated && req.isAuthenticated()) return res.redirect("/folders");
    return res.redirect("/login");
});

app.use("/", authRoutes);
app.use("/folders", folderRoutes);
app.use("/files", fileRoutes);
app.use("/share", shareRoutes);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err.message === "Invalid file type") {
        return res.status(400).render("files/error", { message: "That file type is not allowed." });
    }
    return res.status(500).render("files/error", { message: "Something went wrong. Please try again." });
});

export default app;