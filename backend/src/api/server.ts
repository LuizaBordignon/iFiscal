import { Elysia } from "elysia";

const app = new Elysia()
    .get("/health", () => ({ status: "ok"}))
    .listen(3000);

console.log(`Servidor rodando na porta ${app.server?.port} `);

app.post(
    "/nfse",
    ({ body, headers, set}) =>{
        const apiKey = 
    }
)