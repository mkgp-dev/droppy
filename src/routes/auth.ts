import { Router, Request, Response } from "express";
import passport from "../config/passport";
import bcrypt from "bcrypt";
import prisma from "../config/prisma";
import { registerValidator } from "../middleware/validation";
import { validationResult } from "express-validator";

type AuthInfo = { message?: string } & Record<string, unknown>;

const router = Router();

router.get("/register", (_req, res) => res.render("auth/register", { errors: [] }));

router.post("/register", registerValidator, async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).render("auth/register", { errors: errors.array() });

    const { email, password } = req.body;
    const hashed = await bcrypt.hash(password, 12);
    await prisma.user.create({ data: { email, password: hashed } });
    res.redirect("/login");
});

router.get("/login", (_req, res) => res.render("auth/login", { error: null }));

router.post("/login", (req, res, next) => {
    passport.authenticate("local", (err: unknown, user: Express.User, info: AuthInfo) => {
        if (err) return next(err);
        if (!user) return res.status(400).render("auth/login", { error: info?.message || "Invalid credentials" });
        req.logIn(user, (loginErr) => {
            if (loginErr) return next(loginErr);
            return res.redirect("/folders");
        });
    })(req, res, next);
});

router.post("/logout", (req, res, next) => {
    req.logout((err) => {
        if (err) return next(err);
        res.redirect("/login");
    });
});

export default router;