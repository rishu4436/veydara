CREATE TABLE "api_budgets" (
	"route" text NOT NULL,
	"slot" integer NOT NULL,
	"minute" integer NOT NULL,
	"hits" integer NOT NULL,
	CONSTRAINT "api_budgets_route_slot_pk" PRIMARY KEY("route","slot")
);
