
import { describe, it, expect } from "vitest";
import { validateRegisterName } from "../utils/registerValidation";

describe("validateRegisterName", () => {
    it("should return error when name is empty", () => {
        expect(validateRegisterName("")).toBe("Name is required");
    });

    it("should return error when name contains only spaces", () => {
        expect(validateRegisterName("   ")).toBe("Name is required");
    });

    it("should return error when name has less than 2 characters", () => {
        expect(validateRegisterName("A")).toBe(
            "Name must be between 2 and 80 characters"
        );
    });

    it("should accept a name with exactly 2 characters", () => {
        expect(validateRegisterName("Al")).toBe("");
    });

    it("should return error when name has more than 80 characters", () => {
        expect(validateRegisterName("A".repeat(81))).toBe(
            "Name must be between 2 and 80 characters"
        );
    });

    it("should accept a name with exactly 80 characters", () => {
        expect(validateRegisterName("A".repeat(80))).toBe("");
    });

    it("should return error when name contains numbers", () => {
        expect(validateRegisterName("Alex123")).toBe(
            "Name can contain only letters and spaces"
        );
    });

    it("should return error when name contains special characters", () => {
        expect(validateRegisterName("Alex@")).toBe(
            "Name can contain only letters and spaces"
        );
    });

    it("should accept a valid name", () => {
        expect(validateRegisterName("Alex Morgan")).toBe("");
    });

    it("should accept a name with surrounding spaces", () => {
        expect(validateRegisterName(" Alex Morgan ")).toBe("");
    });
});
