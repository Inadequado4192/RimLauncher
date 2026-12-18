import { defineConfigField } from "#features/user-config/shared";
import z from "zod";

export const GamePathField = defineConfigField("gamePath", z.string().nullable(), null);
