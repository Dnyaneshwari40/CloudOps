import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createIncident, updateIncident } from "../../api/incidents.js";
import { useToast } from "../../components/ToastProvider.jsx";
import { INCIDENT_CATEGORIES, INCIDENT_SEVERITIES, INCIDENT_STATUSES } from "./constants.js";

const initialValues = {
  title: "",
  description: "",
  category: "",
  affectedService: "",
  severity: "Low",
  assignee: "",
  reportedBy: "",
  status: "Open",
  resolutionNotes: "",
};

const fieldClass =
  "mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-4 focus:ring-cyan-100";

function FieldError({ children }) {
  if (!children) return null;
  return <p className="mt-1.5 text-xs font-medium text-rose-700">{children}</p>;
}

function Field({ label, name, error, children, required = false, hint }) {
  return (
    <div>
      <label htmlFor={name} className="text-sm font-semibold text-slate-800">
        {label}
        {required && <span className="ml-1 text-rose-600">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
      <FieldError>{error}</FieldError>
    </div>
  );
}

function allowedStatuses(status) {
  if (status === "Open") return ["Open", "In Progress"];
  if (status === "In Progress") return ["In Progress", "Resolved"];
  return ["Resolved", "Open"];
}

export default function IncidentForm({ incident }) {
  const navigate = useNavigate();
  const notify = useToast();
  const isEditing = Boolean(incident);
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!incident) return;
    setValues({
      title: incident.title,
      description: incident.description,
      category: incident.category,
      affectedService: incident.affectedService,
      severity: incident.severity,
      assignee: incident.assignee ?? "",
      reportedBy: incident.reportedBy,
      status: incident.status,
      resolutionNotes: incident.resolutionNotes ?? "",
    });
  }, [incident]);

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
    setFormError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setFormError("");

    const payload = {
      title: values.title,
      description: values.description,
      category: values.category,
      affectedService: values.affectedService,
      severity: values.severity,
      assignee: values.assignee,
      reportedBy: values.reportedBy,
    };
    if (isEditing) {
      payload.status = values.status;
      if (values.resolutionNotes.trim()) {
        payload.resolutionNotes = values.resolutionNotes;
      }
    }

    try {
      const saved = isEditing
        ? await updateIncident(incident._id, payload)
        : await createIncident(payload);
      notify(isEditing ? "Incident changes saved." : "Incident created.");
      navigate(`/incidents/${saved._id}`);
    } catch (error) {
      setFieldErrors(error.fieldErrors ?? {});
      setFormError(error.message);
      notify(error.message, "error");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-6 border-b border-slate-100 pb-5">
          <h3 className="text-base font-bold text-slate-950">
            {isEditing ? "Incident information" : "Incident details"}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Fields marked with <span className="text-rose-600">*</span> are required.
          </p>
        </div>
        {formError && (
          <div role="alert" className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {formError}
          </div>
        )}
        <div className="grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field label="Incident title" name="title" required error={fieldErrors.title}>
              <input
                id="title"
                name="title"
                value={values.title}
                onChange={updateField}
                className={fieldClass}
                placeholder="e.g. Elevated API error rate"
                minLength={5}
                maxLength={120}
                required
              />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Description" name="description" required error={fieldErrors.description}>
              <textarea
                id="description"
                name="description"
                value={values.description}
                onChange={updateField}
                className={`${fieldClass} min-h-32 resize-y`}
                placeholder="Describe the impact, symptoms, and what you have observed..."
                minLength={10}
                maxLength={3000}
                required
              />
            </Field>
          </div>
          <Field label="Category" name="category" required error={fieldErrors.category}>
            <select
              id="category"
              name="category"
              value={values.category}
              onChange={updateField}
              className={fieldClass}
              required
            >
              <option value="">Select category</option>
              {INCIDENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </Field>
          <Field
            label="Affected service"
            name="affectedService"
            required
            error={fieldErrors.affectedService}
            hint="Service, system, or infrastructure component impacted."
          >
            <input
              id="affectedService"
              name="affectedService"
              value={values.affectedService}
              onChange={updateField}
              className={fieldClass}
              placeholder="e.g. payments-api"
              maxLength={100}
              required
            />
          </Field>
          <Field label="Severity" name="severity" required error={fieldErrors.severity}>
            <select
              id="severity"
              name="severity"
              value={values.severity}
              onChange={updateField}
              className={fieldClass}
              required
            >
              {INCIDENT_SEVERITIES.map((severity) => (
                <option key={severity} value={severity}>{severity}</option>
              ))}
            </select>
          </Field>
          <Field label="Assignee" name="assignee" error={fieldErrors.assignee}>
            <input
              id="assignee"
              name="assignee"
              value={values.assignee}
              onChange={updateField}
              className={fieldClass}
              placeholder="Name or team"
              maxLength={100}
            />
          </Field>
          <Field label="Reported by" name="reportedBy" required error={fieldErrors.reportedBy}>
            <input
              id="reportedBy"
              name="reportedBy"
              value={values.reportedBy}
              onChange={updateField}
              className={fieldClass}
              placeholder="Your name or team"
              minLength={2}
              maxLength={100}
              required
            />
          </Field>
          {isEditing && (
            <Field
              label="Status"
              name="status"
              required
              error={fieldErrors.status}
              hint={values.status === "Resolved" ? "Resolution notes are required before resolving." : undefined}
            >
              <select
                id="status"
                name="status"
                value={values.status}
                onChange={updateField}
                className={fieldClass}
                required
              >
                {allowedStatuses(incident.status).map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </Field>
          )}
          {isEditing && values.status === "Resolved" && (
            <div className="md:col-span-2">
              <Field
                label="Resolution notes"
                name="resolutionNotes"
                required
                error={fieldErrors.resolutionNotes}
                hint="Summarize the fix and how service was restored."
              >
                <textarea
                  id="resolutionNotes"
                  name="resolutionNotes"
                  value={values.resolutionNotes}
                  onChange={updateField}
                  className={`${fieldClass} min-h-28 resize-y`}
                  placeholder="Describe the resolution..."
                  maxLength={3000}
                  required
                />
              </Field>
            </div>
          )}
        </div>
        <div className="mt-8 flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
          <button
            type="button"
            onClick={() => navigate(isEditing ? `/incidents/${incident._id}` : "/incidents")}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : isEditing ? "Save changes" : "Create incident"}
          </button>
        </div>
      </section>
      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-bold text-slate-900">Response guidance</p>
        <ul className="mt-4 space-y-3 text-sm leading-5 text-slate-600">
          <li className="flex gap-2"><span className="text-cyan-700">01</span> Keep the title concise and actionable.</li>
          <li className="flex gap-2"><span className="text-cyan-700">02</span> Include impact and affected service.</li>
          <li className="flex gap-2"><span className="text-cyan-700">03</span> Add clear resolution notes when resolving.</li>
        </ul>
        <div className="mt-5 rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-600">
          New incidents start with Open status. The allowed lifecycle is Open → In Progress → Resolved; resolved incidents may be reopened.
        </div>
      </aside>
    </form>
  );
}
