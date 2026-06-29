import React, { useState } from 'react';
import { evaluateLocally } from './evaluateLocal.js';

export default function App() {
  const [formData, setFormData] = useState({
    post_phd_years: 7.5,
    h_index: 28,
    patent_count: 2,
    current_annual_usd: 85000,
    expected_destination_annual_usd: 42000,
    strategic_field: "bioinformatics",
    target_institution_nirf: 10,

    number_of_dependents: 2,
    school_age_children: 1,
    childcare_needed: false,
    eldercare_responsibility: false,
    partner_relocation_status: "relocating",
    partner_income_dependency: true,
    monthly_family_obligations_usd: 1000,
    emergency_savings_months: 6,
    requires_on_campus_housing: true,
    expected_monthly_housing_cost_usd: 700,
    expected_schooling_cost_usd: 300,
    relocation_support_usd: 10000,

    has_us_retirement_account: true,
    retirement_provider: "Fidelity",
    account_type: "403b",
    retirement_balance_usd: 120000,
    vested_percent: 100,
    age: 38,
    planned_withdrawal_amount_usd: 0,
    expected_tax_residency_after_move: "uncertain",
    destination_country: "India",
    requires_transition_cash: false,
  });

  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const inputStyle = {
    width: "100%",
    padding: "8px",
    marginTop: "5px",
    border: "1px solid #d1d5db",
    borderRadius: "6px",
    boxSizing: "border-box"
  };

  const cardStyle = {
    background: "rgba(255, 255, 255, 0.88)",
    padding: "24px",
    borderRadius: "16px",
    boxShadow: "0 12px 30px rgba(15, 23, 42, 0.10)",
    border: "1px solid rgba(255, 255, 255, 0.65)",
    marginBottom: "22px"
  };

  const familyCardStyle = {
    ...cardStyle,
    background: "#FFF4E8",
    borderLeft: "6px solid #FF9933"
  };

  const retirementCardStyle = {
    ...cardStyle,
    background: "#EEF9F0",
    borderLeft: "6px solid #138808"
  };

  const sectionTitleStyle = {
    marginTop: 0,
    borderBottom: "1px solid #e5e7eb",
    paddingBottom: "10px"
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value
    });
  };

  const numberValue = (value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResults(null);

    const payload = {
      post_phd_years: numberValue(formData.post_phd_years),
      h_index: numberValue(formData.h_index),
      patent_count: numberValue(formData.patent_count),
      current_annual_usd: numberValue(formData.current_annual_usd),
      expected_destination_annual_usd: numberValue(formData.expected_destination_annual_usd),
      strategic_field: formData.strategic_field,
      target_institution_nirf: numberValue(formData.target_institution_nirf),

      number_of_dependents: numberValue(formData.number_of_dependents),
      school_age_children: numberValue(formData.school_age_children),
      childcare_needed: Boolean(formData.childcare_needed),
      eldercare_responsibility: Boolean(formData.eldercare_responsibility),
      partner_relocation_status: formData.partner_relocation_status,
      partner_income_dependency: Boolean(formData.partner_income_dependency),
      monthly_family_obligations_usd: numberValue(formData.monthly_family_obligations_usd),
      emergency_savings_months: numberValue(formData.emergency_savings_months),
      requires_on_campus_housing: Boolean(formData.requires_on_campus_housing),
      expected_monthly_housing_cost_usd: numberValue(formData.expected_monthly_housing_cost_usd),
      expected_schooling_cost_usd: numberValue(formData.expected_schooling_cost_usd),
      relocation_support_usd: numberValue(formData.relocation_support_usd),

      has_us_retirement_account: Boolean(formData.has_us_retirement_account),
      retirement_provider: formData.retirement_provider,
      account_type: formData.account_type,
      retirement_balance_usd: numberValue(formData.retirement_balance_usd),
      vested_percent: numberValue(formData.vested_percent),
      age: numberValue(formData.age),
      planned_withdrawal_amount_usd: numberValue(formData.planned_withdrawal_amount_usd),
      expected_tax_residency_after_move: formData.expected_tax_residency_after_move,
      destination_country: formData.destination_country,
      requires_transition_cash: Boolean(formData.requires_transition_cash),
    };

/*    try {
      const response = await fetch("http://localhost:8000/evaluate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "Backend error");
      }

      const data = await response.json();
      setResults(data);
    } catch (err) {
      console.error(err);
      setError("Could not connect to FastAPI backend. Make sure uvicorn is running on http://localhost:8000.");
    } finally {
      setLoading(false);
    }*/
    try {
      const data = evaluateLocally(payload);
      setResults(data);
    } catch (err) {
      console.error(err);
      setError("Could not evaluate profile locally.");
    } finally {
      setLoading(false);
    }
  };

  const MetricBar = ({ label, value, color }) => {
    const safeValue = Math.max(0, Math.min(Number(value || 0), 100));

    return (
      <div style={{ marginBottom: "18px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
          <strong>{label}</strong>
          <strong style={{ color }}>{safeValue}%</strong>
        </div>
        <div style={{ height: "9px", background: "#e5e7eb", borderRadius: "999px" }}>
          <div
            style={{
              width: `${safeValue}%`,
              height: "100%",
              background: color,
              borderRadius: "999px"
            }}
          />
        </div>
      </div>
    );
  };

  const NumberInput = ({ label, name, step = "1" }) => (
    <label>
      {label}
      <input
        type="number"
        step={step}
        name={name}
        value={formData[name]}
        onChange={handleChange}
        style={inputStyle}
      />
    </label>
  );

  const TextInput = ({ label, name }) => (
    <label>
      {label}
      <input
        type="text"
        name={name}
        value={formData[name]}
        onChange={handleChange}
        style={inputStyle}
      />
    </label>
  );

  const SelectInput = ({ label, name, options }) => (
    <label>
      {label}
      <select
        name={name}
        value={formData[name]}
        onChange={handleChange}
        style={inputStyle}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </label>
  );

  const CheckboxInput = ({ label, name }) => (
    <label>
      <input
        type="checkbox"
        name={name}
        checked={Boolean(formData[name])}
        onChange={handleChange}
      />{" "}
      {label}
    </label>
  );

  return (
    // <div style={{ maxWidth: "1180px", margin: "32px auto", padding: "20px" }}>
    <div className="page-shell" style={{ maxWidth: "1180px", margin: "32px auto", padding: "20px" }}>
      <header style={{ textAlign: "center", marginBottom: "35px" }}>
        <h1 style={{ fontSize: "2.4rem", marginBottom: "8px" }}>
          GharWapasi Repatriation Decision Engine
        </h1>
        <p style={{ color: "#4b5563", fontSize: "1rem", maxWidth: "820px", margin: "0 auto" }}>
          A prototype decision-support tool for academic repatriation, family transition cost,
          and retirement portability planning. This demo runs fully in your browser and does not save or transmit your responses.
        </p>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "1.05fr 0.95fr", gap: "28px" }}>
        <section>
          <form onSubmit={handleSubmit}>
            <div style={cardStyle}>
              <h2 style={sectionTitleStyle}>Academic Profile</h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <NumberInput label="Years Post-PhD" name="post_phd_years" step="0.5" />
                <NumberInput label="h-index" name="h_index" />
                <NumberInput label="Patent Count" name="patent_count" />
                <NumberInput label="Target Institution NIRF Rank" name="target_institution_nirf" />
                <NumberInput label="Current Annual Income USD" name="current_annual_usd" />
                <NumberInput label="Expected Destination Annual Income USD" name="expected_destination_annual_usd" />
                <TextInput label="Strategic Field" name="strategic_field" />
              </div>
            </div>

            {/*<div style={cardStyle}>*/}
            <div style={familyCardStyle}>
              <h2 style={sectionTitleStyle}>Family Transition Cost & Support</h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <NumberInput label="Number of Dependents" name="number_of_dependents" />
                <NumberInput label="School-Age Children" name="school_age_children" />
                <NumberInput label="Monthly Family Obligations USD" name="monthly_family_obligations_usd" />
                <NumberInput label="Emergency Savings Runway Months" name="emergency_savings_months" />
                <NumberInput label="Expected Monthly Housing Cost USD" name="expected_monthly_housing_cost_usd" />
                <NumberInput label="Expected Monthly Schooling Cost USD" name="expected_schooling_cost_usd" />
                <NumberInput label="Relocation Support USD" name="relocation_support_usd" />

                <SelectInput
                  label="Partner Relocation Status"
                  name="partner_relocation_status"
                  options={[
                    { value: "relocating", label: "Relocating together" },
                    { value: "seeking_work", label: "Relocating and seeking work" },
                    { value: "staying_abroad", label: "Staying abroad temporarily" },
                    { value: "no_partner", label: "No partner / not applicable" },
                  ]}
                />
              </div>

              <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", marginTop: "16px" }}>
                <CheckboxInput label="Childcare Needed" name="childcare_needed" />
                <CheckboxInput label="Eldercare Responsibility" name="eldercare_responsibility" />
                <CheckboxInput label="Partner Income Dependency" name="partner_income_dependency" />
                <CheckboxInput label="Requires On-Campus Housing" name="requires_on_campus_housing" />
              </div>
            </div>

            {/*<div style={cardStyle}>*/}
            <div style={retirementCardStyle}>
              <h2 style={sectionTitleStyle}>Deferred Wealth & Retirement Portability</h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <TextInput label="Retirement Provider" name="retirement_provider" />

                <SelectInput
                  label="Account Type"
                  name="account_type"
                  options={[
                    { value: "401k", label: "401(k)" },
                    { value: "403b", label: "403(b)" },
                    { value: "traditional_ira", label: "Traditional IRA" },
                    { value: "roth_ira", label: "Roth IRA" },
                    { value: "hsa", label: "HSA" },
                    { value: "taxable_brokerage", label: "Taxable Brokerage" },
                    { value: "other", label: "Other" },
                  ]}
                />

                <NumberInput label="Retirement Balance USD" name="retirement_balance_usd" />
                <NumberInput label="Vested Percent" name="vested_percent" />
                <NumberInput label="Age" name="age" />
                <NumberInput label="Planned Withdrawal Amount USD" name="planned_withdrawal_amount_usd" />

                <SelectInput
                  label="Expected Tax Residency After Move"
                  name="expected_tax_residency_after_move"
                  options={[
                    { value: "us_tax_resident", label: "U.S. tax resident" },
                    { value: "non_us_tax_resident", label: "Non-U.S. tax resident" },
                    { value: "uncertain", label: "Uncertain" },
                  ]}
                />

                <TextInput label="Destination Country" name="destination_country" />
              </div>

              <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", marginTop: "16px" }}>
                <CheckboxInput label="Has U.S. Retirement Account" name="has_us_retirement_account" />
                <CheckboxInput label="Requires Transition Cash" name="requires_transition_cash" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: "14px",
                background: "#2563eb",
                color: "#ffffff",
                border: "none",
                borderRadius: "10px",
                fontWeight: "800",
                cursor: "pointer",
                fontSize: "1rem"
              }}
            >
              {loading ? "Evaluating..." : "Generate GharWapasi Diagnosis"}
            </button>
          </form>
        </section>

        <section>
          <div style={{ ...cardStyle, position: "sticky", top: "24px" }}>
            <h2 style={sectionTitleStyle}>Decision Output</h2>

            {error && (
              <div style={{ background: "#fee2e2", color: "#991b1b", padding: "12px", borderRadius: "8px", marginBottom: "15px" }}>
                {error}
              </div>
            )}

            {!results && !error && (
              <div style={{ color: "#6b7280", border: "2px dashed #d1d5db", padding: "35px", borderRadius: "10px", textAlign: "center" }}>
                Enter profile values and run the engine.
              </div>
            )}

            {results && (
              <div>
                <h3 style={{ color: "#2563eb" }}>
                  Eligible Tier: {results.eligible_tier}
                </h3>

                <MetricBar label="Academic Fit Score" value={results.academic_fit_score} color="#2563eb" />
                <MetricBar label="Financial Transition Risk" value={results.financial_transition_risk_pct} color="#9333ea" />
                <MetricBar label="Family Transition Risk" value={results.family_transition_risk_pct} color="#dc2626" />
                <MetricBar label="Retirement Portability Risk" value={results.retirement_portability_risk_pct} color="#f97316" />
                <MetricBar label="Procurement Delay Risk" value={results.procurement_delay_risk_pct} color="#ca8a04" />
                <MetricBar label="Tenure-Track Absorption Probability" value={results.tenure_track_absorption_prob} color="#16a34a" />

                <div style={{ background: "#f8fafc", borderLeft: "4px solid #2563eb", padding: "14px", borderRadius: "8px", marginTop: "18px" }}>
                  <strong>Recommendation</strong>
                  <p style={{ lineHeight: 1.5 }}>{results.recommendation}</p>
                </div>

                <div style={{ background: "#fff7ed", borderLeft: "4px solid #f97316", padding: "14px", borderRadius: "8px", marginTop: "18px" }}>
                  <strong>Retirement Action Note</strong>
                  <p style={{ lineHeight: 1.5 }}>{results.retirement_action_note}</p>
                </div>

                <div style={{ marginTop: "20px" }}>
                  <strong>Negotiation Package</strong>
                  <ul style={{ paddingLeft: "22px", lineHeight: 1.5 }}>
                    {results.negotiation_package.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>

                {results.warnings.length > 0 && (
                  <div style={{ background: "#fef2f2", borderLeft: "4px solid #dc2626", padding: "14px", borderRadius: "8px", marginTop: "18px" }}>
                    <strong>Warnings</strong>
                    <ul style={{ paddingLeft: "22px", lineHeight: 1.5 }}>
                      {results.warnings.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
