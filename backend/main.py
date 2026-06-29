from typing import List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="GharWapasi Repatriation Engine")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    return max(low, min(high, value))


class CandidateProfile(BaseModel):
    # Academic profile
    post_phd_years: float
    h_index: int
    patent_count: int
    current_annual_usd: float
    expected_destination_annual_usd: float
    strategic_field: str
    target_institution_nirf: int

    # Family transition profile
    number_of_dependents: int = Field(ge=0)
    school_age_children: int = Field(ge=0)
    childcare_needed: bool
    eldercare_responsibility: bool
    partner_relocation_status: str
    partner_income_dependency: bool
    monthly_family_obligations_usd: float
    emergency_savings_months: float
    requires_on_campus_housing: bool
    expected_monthly_housing_cost_usd: float
    expected_schooling_cost_usd: float
    relocation_support_usd: float

    # Retirement portability profile
    has_us_retirement_account: bool
    retirement_provider: str
    account_type: str
    retirement_balance_usd: float
    vested_percent: float
    age: int
    planned_withdrawal_amount_usd: float
    expected_tax_residency_after_move: str
    destination_country: str
    requires_transition_cash: bool


class DiagnosticResponse(BaseModel):
    eligible_tier: str
    academic_fit_score: float
    financial_transition_risk_pct: float
    family_transition_risk_pct: float
    retirement_portability_risk_pct: float
    procurement_delay_risk_pct: float
    tenure_track_absorption_prob: float
    recommendation: str
    negotiation_package: List[str]
    retirement_action_note: str
    warnings: List[str]


@app.post("/evaluate", response_model=DiagnosticResponse)
def evaluate_profile(profile: CandidateProfile):
    try:
        # -------------------------
        # 1. Academic fit score
        # -------------------------
        if profile.post_phd_years < 5:
            tier = "Young Research Fellow"
        elif 5 <= profile.post_phd_years < 10:
            tier = "Senior Fellow"
        else:
            tier = "Research Chair"

        strategic_fields = {
            "bioinformatics",
            "advanced computing",
            "ai",
            "artificial intelligence",
            "healthcare",
            "biotech",
            "biomedical data science",
            "computational biology",
            "genomics",
            "proteomics",
            "data science",
        }

        field = profile.strategic_field.strip().lower()
        field_multiplier = 1.15 if field in strategic_fields else 0.9

        academic_raw = (
            profile.h_index * 2.0
            + profile.patent_count * 10.0
            + profile.post_phd_years * 2.0
        )

        academic_fit = clamp((academic_raw * field_multiplier) - (profile.target_institution_nirf * 0.12))

        # -------------------------
        # 2. Family transition risk
        # -------------------------
        dependent_load = min(30.0, profile.number_of_dependents * 8.0)

        schooling_load = min(
            25.0,
            profile.school_age_children * 7.0 + (profile.expected_schooling_cost_usd / 1000.0) * 2.0,
        )

        childcare_load = 15.0 if profile.childcare_needed else 0.0
        eldercare_load = 12.0 if profile.eldercare_responsibility else 0.0
        partner_dependency_load = 12.0 if profile.partner_income_dependency else 0.0

        partner_status = profile.partner_relocation_status.strip().lower()
        if partner_status == "relocating":
            partner_disruption = 8.0
        elif partner_status == "seeking_work":
            partner_disruption = 18.0
        elif partner_status == "staying_abroad":
            partner_disruption = 15.0
        elif partner_status == "no_partner":
            partner_disruption = 0.0
        else:
            partner_disruption = 10.0

        housing_load = 5.0 if profile.requires_on_campus_housing else 12.0
        housing_load += min(15.0, profile.expected_monthly_housing_cost_usd / 1000.0 * 5.0)

        obligation_load = min(20.0, profile.monthly_family_obligations_usd / 500.0)

        family_support_buffer = 0.0
        family_support_buffer += min(20.0, profile.emergency_savings_months * 3.0)
        family_support_buffer += min(20.0, profile.relocation_support_usd / 5000.0 * 5.0)
        family_support_buffer += 10.0 if profile.requires_on_campus_housing else 0.0

        family_risk = clamp(
            dependent_load
            + schooling_load
            + childcare_load
            + eldercare_load
            + partner_dependency_load
            + partner_disruption
            + housing_load
            + obligation_load
            - family_support_buffer
        )

        # -------------------------
        # 3. Financial transition risk
        # -------------------------
        salary_drop_pct = 0.0
        if profile.current_annual_usd > 0:
            salary_drop_pct = max(
                0.0,
                ((profile.current_annual_usd - profile.expected_destination_annual_usd) / profile.current_annual_usd) * 100.0,
            )

        expected_monthly_income = max(1.0, profile.expected_destination_annual_usd / 12.0)
        estimated_monthly_fixed_costs = (
            profile.monthly_family_obligations_usd
            + profile.expected_monthly_housing_cost_usd
            + profile.expected_schooling_cost_usd
        )

        fixed_cost_pressure = clamp((estimated_monthly_fixed_costs / expected_monthly_income) * 50.0)
        savings_buffer = min(30.0, profile.emergency_savings_months * 4.0)
        relocation_buffer = min(25.0, profile.relocation_support_usd / 10000.0 * 10.0)

        financial_risk = clamp(
            salary_drop_pct * 0.45
            + fixed_cost_pressure
            + family_risk * 0.15
            - savings_buffer
            - relocation_buffer
        )

        # -------------------------
        # 4. Retirement portability risk
        # -------------------------
        warnings = []

        if not profile.has_us_retirement_account:
            retirement_risk = 0.0
            retirement_note = "No U.S.-based retirement account was included. Retirement portability risk is not modeled."
        else:
            account = profile.account_type.strip().lower()
            destination = profile.destination_country.strip().lower()
            tax_status = profile.expected_tax_residency_after_move.strip().lower()

            account_risk = {
                "401k": 18.0,
                "401(k)": 18.0,
                "403b": 18.0,
                "403(b)": 18.0,
                "traditional_ira": 14.0,
                "roth_ira": 12.0,
                "hsa": 22.0,
                "taxable_brokerage": 8.0,
            }.get(account, 15.0)

            balance_risk = 5.0 if profile.retirement_balance_usd >= 50000 else 0.0
            balance_risk += 5.0 if profile.retirement_balance_usd >= 200000 else 0.0

            withdrawal_risk = 0.0
            if profile.planned_withdrawal_amount_usd > 0:
                withdrawal_risk += 25.0
                warnings.append("Planned retirement withdrawal detected. Review tax, withholding, and penalty implications before using retirement assets for relocation.")

                if profile.age < 59:
                    withdrawal_risk += 20.0
                    warnings.append("Possible early-withdrawal penalty risk because age is below the usual U.S. retirement withdrawal age threshold.")

            tax_residency_risk = 0.0
            if tax_status in {"non_us_tax_resident", "uncertain"}:
                tax_residency_risk += 20.0
                warnings.append("Tax residency after move is non-U.S. or uncertain. Review W-8BEN, treaty treatment, and withholding rules with a qualified tax advisor.")

            cross_border_risk = 0.0
            if destination not in {"usa", "united states", "us", "u.s."}:
                cross_border_risk += 15.0
                warnings.append("Cross-border account access and contribution restrictions may apply after relocation.")

            liquidity_pressure = 10.0 if profile.requires_transition_cash else 0.0
            vested_buffer = clamp(profile.vested_percent, 0.0, 100.0) / 100.0
            unvested_penalty = (1.0 - vested_buffer) * 15.0

            retirement_risk = clamp(
                account_risk
                + balance_risk
                + withdrawal_risk
                + tax_residency_risk
                + cross_border_risk
                + liquidity_pressure
                + unvested_penalty
            )

            if profile.planned_withdrawal_amount_usd > 0:
                retirement_note = (
                    "Do not treat retirement assets as ordinary relocation cash. "
                    "Before withdrawal, compare tax drag, early penalty risk, withholding, and long-term compounding loss against negotiating a relocation bridge package."
                )
            else:
                retirement_note = (
                    "First-pass strategy favors preserving retirement assets and using institutional relocation support, savings, or bridge funding for transition costs."
                )

        # -------------------------
        # 5. Procurement and absorption
        # -------------------------
        procurement_risk = clamp(45.0 + (profile.target_institution_nirf * 0.2) - (academic_fit * 0.05))

        absorption_prob = clamp(
            30.0
            + academic_fit * 0.45
            - financial_risk * 0.15
            - family_risk * 0.10
            - retirement_risk * 0.05
        )

        # -------------------------
        # 6. Negotiation package
        # -------------------------
        negotiation_package = []

        if financial_risk >= 45:
            negotiation_package.append("Relocation bridge package or signing support to avoid liquidating retirement assets.")

        if profile.requires_on_campus_housing or profile.expected_monthly_housing_cost_usd > 1000:
            negotiation_package.append("Written on-campus housing or subsidized housing commitment.")

        if profile.school_age_children > 0:
            negotiation_package.append("School transition support, admissions support, or schooling allowance.")

        if profile.childcare_needed:
            negotiation_package.append("Childcare support or dependent-care allowance during first 6-12 months.")

        if profile.eldercare_responsibility:
            negotiation_package.append("Flexible joining timeline and eldercare-aware transition plan.")

        if profile.has_us_retirement_account:
            negotiation_package.append("Cross-border tax and retirement consultation before resignation or rollover decisions.")

        if procurement_risk >= 55:
            negotiation_package.append("Written startup procurement timeline with bridge access to shared facilities.")

        if not negotiation_package:
            negotiation_package.append("Standard relocation support, clear appointment terms, and written transition milestones.")

        # -------------------------
        # 7. Recommendation
        # -------------------------
        combined_risk = (financial_risk * 0.35) + (family_risk * 0.30) + (retirement_risk * 0.20) + (procurement_risk * 0.15)

        if academic_fit >= 70 and combined_risk < 45:
            recommendation = (
                f"Strong academic fit for {tier}. Transition risk is manageable. "
                "Proceed to institution-specific negotiation with written support terms."
            )
        elif academic_fit >= 60 and combined_risk >= 45:
            recommendation = (
                f"Academically viable for {tier}, but transition risk is material. "
                "Do not evaluate the offer on salary alone. Negotiate housing, family transition support, relocation bridge funding, and retirement/tax review before accepting."
            )
        elif academic_fit >= 45:
            recommendation = (
                "Moderate academic fit with significant transition complexity. "
                "Consider targeting institutions with stronger housing, startup, and family-support infrastructure."
            )
        else:
            recommendation = (
                "Current profile may require strengthening or a different institutional target. "
                "Consider improving grant/patent/publication positioning or selecting a lower-friction destination."
            )

        return DiagnosticResponse(
            eligible_tier=tier,
            academic_fit_score=round(academic_fit, 2),
            financial_transition_risk_pct=round(financial_risk, 2),
            family_transition_risk_pct=round(family_risk, 2),
            retirement_portability_risk_pct=round(retirement_risk, 2),
            procurement_delay_risk_pct=round(procurement_risk, 2),
            tenure_track_absorption_prob=round(absorption_prob, 2),
            recommendation=recommendation,
            negotiation_package=negotiation_package,
            retirement_action_note=retirement_note,
            warnings=warnings,
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
