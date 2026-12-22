import {drizzle} from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as tabelas from "./schema.ts"

const conexao = postgres(process.env.DATABASE_URL!);

export const banco = drizzle(conexao, { schema: tabelas });