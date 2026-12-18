import z from "zod";
import { defineConfigField } from "#features/user-config/shared";

export const SteamPathField = defineConfigField("steamPath", z.string().nullable(), null);