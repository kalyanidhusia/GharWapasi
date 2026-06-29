export function clamp(value, low = 0, high = 100) {
  return Math.max(low, Math.min(high, value));
}

export function evaluateLocally(profile) {
  let tier = "Young Research Fellow";
  if (profile.post_phd_years >= 5 && profile.post_phd_years < 10) {
    tier = "Senior Fellow";
  } else if (profile.post_phd_years >= 10) {
    tier = "Research Chair";
  }

  const strategicFields = new Set([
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
  ]);

  const field = String(profile.strategic_field || "").trim().toLowerCase();
  const fieldMultiplier = strategicFields.has(field) ? 1.15 : 0.9;

  const academicRaw =
    profile.h_index * 2 +
    profile.patent_count * 10 +
    profile.post_phd_years * 2;

  const academicFit = clamp(
    academicRaw * fieldMultiplier - profile.target_institution_nirf * 0.12
  );

  const dependentLoad = Math.min(30, profile.number_of_dependents * 8);

  const schoolingLoad = Math.min(
    25,
    profile.school_age_children * 7 +
      (profile.expected_schooling_cost_usd / 1000) * 2
  );

  const childcareLoad = profile.childcare_needed ? 15 : 0;
  const eldercareLoad = profile.eldercare_responsibility ? 12 : 0;
  const partnerDependencyLoad = profile.partner_income_dependency ? 12 : 0;

  let partnerDisruption = 10;
  if (profile.partner_relocation_status === "relocating") partnerDisruption = 8;
  if (profile.partner_relocation_status === "seeking_work") partnerDisruption = 18;
  if (profile.partner_relocation_status === "staying_abroad") partnerDisruption = 15;
  if (profile.partner_relocation_status === "no_partner") partnerDisruption = 0;

  let housingLoad = profile.requires_on_campus_housing ? 5 : 12;
  housingLoad += Math.min(15, (profile.expected_monthly_housing_cost_usd / 1000) * 5);

  const obligationLoad = Math.min(20, profile.monthly_family_obligations_usd / 500);

  let familySupportBuffer = 0;
  familySupportBuffer += Math.min(20, profile.emergency_savings_months * 3);
  familySupportBuffer += Math.min(20, (profile.relocation_support_usd / 5000) * 5);
  familySupportBuffer += profile.requires_on_campus_housing ? 10 : 0;

  const familyRisk = clamp(
    dependentLoad +
      schoolingLoad +
      childcareLoad +
      eldercareLoad +
      partnerDependencyLoad +
      partnerDisruption +
      housingLoad +
      obligationLoad -
      familySupportBuffer
  );

  let salaryDropPct = 0;
  if (profile.current_annual_usd > 0) {
    salaryDropPct = Math.max(
      0,
      ((profile.current_annual_usd - profile.expected_destination_annual_usd) /
        profile.current_annual_usd) *
        100
    );
  }

  const expectedMonthlyIncome = Math.max(1, profile.expected_destination_annual_usd / 12);
  const estimatedMonthlyFixedCosts =
    profile.monthly_family_obligations_usd +
    profile.expected_monthly_housing_cost_usd +
    profile.expected_schooling_cost_usd;

  const fixedCostPressure = clamp((estimatedMonthlyFixedCosts / expectedMonthlyIncome) * 50);
  const savingsBuffer = Math.min(30, profile.emergency_savings_months * 4);
  const relocationBuffer = Math.min(25, (profile.relocation_support_usd / 10000) * 10);

  const financialRisk = clamp(
    salaryDropPct * 0.45 +
      fixedCostPressure +
      familyRisk * 0.15 -
      savingsBuffer -
      relocationBuffer
  );

  const warnings = [];
  let retirementRisk = 0;
  let retirementActionNote =
    "No U.S.-based retirement account was included. Retirement portability risk is not modeled.";

  if (profile.has_us_retirement_account) {
    const account = String(profile.account_type || "").trim().toLowerCase();
    const destination = String(profile.destination_country || "").trim().toLowerCase();
    const taxStatus = String(profile.expected_tax_residency_after_move || "").trim().toLowerCase();

    const accountRiskMap = {
      "401k": 18,
      "401(k)": 18,
      "403b": 18,
      "403(b)": 18,
      "traditional_ira": 14,
      "roth_ira": 12,
      "hsa": 22,
      "taxable_brokerage": 8,
    };

    const accountRisk = accountRiskMap[account] ?? 15;

    let balanceRisk = 0;
    if (profile.retirement_balance_usd >= 50000) balanceRisk += 5;
    if (profile.retirement_balance_usd >= 200000) balanceRisk += 5;

    let withdrawalRisk = 0;
    if (profile.planned_withdrawal_amount_usd > 0) {
      withdrawalRisk += 25;
      warnings.push(
        "Planned retirement withdrawal detected. Review tax, withholding, and penalty implications before using retirement assets for relocation."
      );

      if (profile.age < 59) {
        withdrawalRisk += 20;
        warnings.push(
          "Possible early-withdrawal penalty risk because age is below the usual U.S. retirement withdrawal age threshold."
        );
      }
    }

    let taxResidencyRisk = 0;
    if (taxStatus === "non_us_tax_resident" || taxStatus === "uncertain") {
      taxResidencyRisk += 20;
      warnings.push(
        "Tax residency after move is non-U.S. or uncertain. Review W-8BEN, treaty treatment, and withholding rules with a qualified tax advisor."
      );
    }

    let crossBorderRisk = 0;
    if (!["usa", "united states", "us", "u.s."].includes(destination)) {
      crossBorderRisk += 15;
      warnings.push(
        "Cross-border account access and contribution restrictions may apply after relocation."
      );
    }

    const liquidityPressure = profile.requires_transition_cash ? 10 : 0;
    const vestedBuffer = clamp(profile.vested_percent, 0, 100) / 100;
    const unvestedPenalty = (1 - vestedBuffer) * 15;

    retirementRisk = clamp(
      accountRisk +
        balanceRisk +
        withdrawalRisk +
        taxResidencyRisk +
        crossBorderRisk +
        liquidityPressure +
        unvestedPenalty
    );

    retirementActionNote =
      profile.planned_withdrawal_amount_usd > 0
        ? "Do not treat retirement assets as ordinary relocation cash. Before withdrawal, compare tax drag, early penalty risk, withholding, and long-term compounding loss against negotiating a relocation bridge package."
        : "First-pass strategy favors preserving retirement assets and using institutional relocation support, savings, or bridge funding for transition costs.";
  }

  const procurementRisk = clamp(
    45 + profile.target_institution_nirf * 0.2 - academicFit * 0.05
  );

  const absorptionProb = clamp(
    30 +
      academicFit * 0.45 -
      financialRisk * 0.15 -
      familyRisk * 0.1 -
      retirementRisk * 0.05
  );

  const negotiationPackage = [];

  if (financialRisk >= 45) {
    negotiationPackage.push(
      "Relocation bridge package or signing support to avoid liquidating retirement assets."
    );
  }

  if (profile.requires_on_campus_housing || profile.expected_monthly_housing_cost_usd > 1000) {
    negotiationPackage.push("Written on-campus housing or subsidized housing commitment.");
  }

  if (profile.school_age_children > 0) {
    negotiationPackage.push("School transition support, admissions support, or schooling allowance.");
  }

  if (profile.childcare_needed) {
    negotiationPackage.push("Childcare support or dependent-care allowance during first 6-12 months.");
  }

  if (profile.eldercare_responsibility) {
    negotiationPackage.push("Flexible joining timeline and eldercare-aware transition plan.");
  }

  if (profile.has_us_retirement_account) {
    negotiationPackage.push(
      "Cross-border tax and retirement consultation before resignation or rollover decisions."
    );
  }

  if (procurementRisk >= 55) {
    negotiationPackage.push(
      "Written startup procurement timeline with bridge access to shared facilities."
    );
  }

  if (negotiationPackage.length === 0) {
    negotiationPackage.push(
      "Standard relocation support, clear appointment terms, and written transition milestones."
    );
  }

  const combinedRisk =
    financialRisk * 0.35 +
    familyRisk * 0.3 +
    retirementRisk * 0.2 +
    procurementRisk * 0.15;

  let recommendation = "";

  if (academicFit >= 70 && combinedRisk < 45) {
    recommendation = `Strong academic fit for ${tier}. Transition risk is manageable. Proceed to institution-specific negotiation with written support terms.`;
  } else if (academicFit >= 60 && combinedRisk >= 45) {
    recommendation = `Academically viable for ${tier}, but transition risk is material. Do not evaluate the offer on salary alone. Negotiate housing, family transition support, relocation bridge funding, and retirement/tax review before accepting.`;
  } else if (academicFit >= 45) {
    recommendation =
      "Moderate academic fit with significant transition complexity. Consider targeting institutions with stronger housing, startup, and family-support infrastructure.";
  } else {
    recommendation =
      "Current profile may require strengthening or a different institutional target. Consider improving grant/patent/publication positioning or selecting a lower-friction destination.";
  }

  return {
    eligible_tier: tier,
    academic_fit_score: Number(academicFit.toFixed(2)),
    financial_transition_risk_pct: Number(financialRisk.toFixed(2)),
    family_transition_risk_pct: Number(familyRisk.toFixed(2)),
    retirement_portability_risk_pct: Number(retirementRisk.toFixed(2)),
    procurement_delay_risk_pct: Number(procurementRisk.toFixed(2)),
    tenure_track_absorption_prob: Number(absorptionProb.toFixed(2)),
    recommendation,
    negotiation_package: negotiationPackage,
    retirement_action_note: retirementActionNote,
    warnings,
  };
}
