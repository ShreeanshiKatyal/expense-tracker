"""Traccia Spese API. Run with:  uvicorn main:app --reload  (from the backend folder)"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import auth, budget, categories, expenses, receipts

app = FastAPI(
    title="Traccia Spese API",
    description="Track daily expenses, categorise spending, search, scan bills and plan budgets.",
    version="0.4.0",
)

# Lets the app (running on a different address) call this API.
# Logins use tokens, not cookies, so allowing all origins is safe here.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(categories.router)
app.include_router(expenses.router)
app.include_router(budget.router)
app.include_router(receipts.router)


@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "docs": "/docs"}
