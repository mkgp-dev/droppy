import { body } from "express-validator";

export const registerValidator = [
    body("email").isEmail().normalizeEmail(),
    body("password").isLength({ min: 8 }),
    body("confirmPassword")
        .custom((value, { req }) => value === req.body.password)
        .withMessage("Passwords must match"),
];

export const folderValidator = [
    body("name").isLength({ min: 1, max: 120 }).trim(),
];