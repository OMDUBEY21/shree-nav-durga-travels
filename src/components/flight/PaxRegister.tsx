"use client";

import { useState } from "react";
import { useFieldArray, useForm, type FieldPath, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { deletePaxRecord, findPaxRecords, savePaxRecord, type PaxRecordItem } from "@/app/actions/flight";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { FormField, Section, inputClass } from "@/components/FormField";
import { FieldError, fieldClass } from "@/components/flight/formParts";
import { PassportIcon, PlusIcon, SearchIcon, TrashIcon, UsersIcon } from "@/components/icons";
import { MAX_REGISTER_MEMBERS, formatFlightDate, localToday } from "@/lib/flight/constants";
import { paxRecordSchema, type PaxRecordInput, type PaxRecordValues } from "@/lib/flight/validation";

const emptyMember = () => ({ name: "", dob: "", passportNo: "" });
const emptyRecord = (): PaxRecordInput => ({ name: "", members: [emptyMember()] });

/** The Access "Pax Details" form, with its Add Record and Find Record buttons. */
export function PaxRegister({ initialRecords }: { initialRecords: PaxRecordItem[] }) {
  const [records, setRecords] = useState(initialRecords);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PaxRecordItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PaxRecordInput, unknown, PaxRecordValues>({
    resolver: zodResolver(paxRecordSchema),
    defaultValues: emptyRecord(),
  });
  const { fields, append, remove } = useFieldArray({ control, name: "members" });

  const find = async (q: string) => {
    try {
      const result = await findPaxRecords(q);
      if (result.success) setRecords(result.records);
      else setMessage({ ok: false, text: result.error });
    } catch {
      setMessage({ ok: false, text: "We couldn't reach the server." });
    }
  };

  const addRecord = () => {
    setEditingId(null);
    setMessage(null);
    reset(emptyRecord());
  };

  const edit = (record: PaxRecordItem) => {
    setEditingId(record.id);
    setMessage(null);
    reset({ name: record.name, members: record.members });
  };

  const onSubmit: SubmitHandler<PaxRecordValues> = async (values) => {
    setMessage(null);
    try {
      const result = await savePaxRecord(editingId, values);
      if (!result.success) {
        setMessage({ ok: false, text: result.error });
        for (const [path, text] of Object.entries(result.fieldErrors ?? {})) {
          setError(path as FieldPath<PaxRecordInput>, { message: text });
        }
        return;
      }
      addRecord();
      setMessage({ ok: true, text: `Record for ${values.name} saved.` });
      await find(query);
    } catch {
      setMessage({ ok: false, text: "We couldn't reach the server." });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const result = await deletePaxRecord(deleteTarget.id);
      if (result.success) {
        if (editingId === deleteTarget.id) addRecord();
        await find(query);
      } else setMessage({ ok: false, text: result.error });
    } catch {
      setMessage({ ok: false, text: "We couldn't reach the server." });
    }
    setIsDeleting(false);
    setDeleteTarget(null);
  };

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Section title={editingId === null ? "New Record" : "Edit Record"} icon={<PassportIcon className="h-5 w-5" />}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {message && (
            <p
              role={message.ok ? "status" : "alert"}
              className={`rounded-lg border px-4 py-3 text-sm ${message.ok ? "border-green-300 bg-green-50 text-green-800" : "border-red-300 bg-red-50 text-red-800"}`}
            >
              {message.text}
            </p>
          )}
          <FormField label="Name" htmlFor="recordName" required error={errors.name?.message} className="max-w-md">
            <input id="recordName" maxLength={255} className={fieldClass(errors.name)} {...register("name")} />
          </FormField>
          <FieldError message={errors.members?.root?.message ?? errors.members?.message} />
          {fields.map((field, i) => {
            const e = errors.members?.[i];
            return (
              <div key={field.id} className="grid grid-cols-1 items-start gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_40px]">
                <label className="block text-xs font-bold text-label-blue">
                  R Pax {i + 1}
                  <input maxLength={255} className={fieldClass(e?.name, "mt-1 uppercase")} {...register(`members.${i}.name`)} />
                  <FieldError message={e?.name?.message} />
                </label>
                <label className="block text-xs font-bold text-label-blue">
                  R DOB {i + 1}
                  <input type="date" max={localToday()} className={fieldClass(e?.dob, "mt-1")} {...register(`members.${i}.dob`)} />
                  <FieldError message={e?.dob?.message} />
                </label>
                <label className="block text-xs font-bold text-label-blue">
                  Passport {i + 1}
                  <input maxLength={255} autoComplete="off" className={fieldClass(e?.passportNo, "mt-1 uppercase")} {...register(`members.${i}.passportNo`)} />
                  <FieldError message={e?.passportNo?.message} />
                </label>
                <button
                  type="button"
                  onClick={() => remove(i)}
                  disabled={fields.length === 1}
                  aria-label={`Remove passenger ${i + 1}`}
                  className="flex h-[46px] items-center justify-center self-end rounded-lg text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:text-slate-300"
                >
                  <TrashIcon className="h-5 w-5" />
                </button>
              </div>
            );
          })}
          <div className="flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={() => append(emptyMember())}
              disabled={fields.length >= MAX_REGISTER_MEMBERS}
              className="inline-flex items-center gap-2 rounded-md border border-blue-700 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
            >
              <PlusIcon className="h-4 w-4" />
              Add Passenger
            </button>
            <button type="submit" disabled={isSubmitting} className="rounded-md bg-blue-700 px-6 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:bg-blue-300">
              {isSubmitting ? "Saving…" : "Save Record"}
            </button>
          </div>
        </form>
      </Section>

      <Section
        title="Saved Records"
        icon={<UsersIcon className="h-5 w-5" />}
        action={
          <button type="button" onClick={addRecord} className="inline-flex items-center gap-2 rounded-lg border border-blue-700 bg-white px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">
            <PlusIcon className="h-4 w-4" />
            Add Record
          </button>
        }
      >
        <form
          className="mb-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            find(query);
          }}
        >
          <input aria-label="Search records" placeholder="Name or passport number" value={query} onChange={(e) => setQuery(e.target.value)} className={inputClass} />
          <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white hover:bg-blue-800">
            <SearchIcon className="h-4 w-4" />
            Find Record
          </button>
        </form>
        <ul className="space-y-2">
          {records.length === 0 && <li className="py-4 text-center text-sm text-slate-500">No records found.</li>}
          {records.map((record) => (
            <li key={record.id} className="rounded-lg border border-border-blue/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-label-blue">{record.name}</p>
                <div className="flex gap-2 text-sm font-semibold">
                  <button type="button" onClick={() => edit(record)} className="text-blue-700 hover:underline">
                    Edit
                  </button>
                  <button type="button" onClick={() => setDeleteTarget(record)} className="text-red-600 hover:underline">
                    Delete
                  </button>
                </div>
              </div>
              <ul className="mt-1 text-sm text-slate-600">
                {record.members.map((m, i) => (
                  <li key={i}>
                    {m.name}
                    {m.dob && ` · ${formatFlightDate(m.dob)}`}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this record?"
          message={`The saved passengers under "${deleteTarget.name}" will be permanently removed.`}
          confirmLabel="Delete"
          isBusy={isDeleting}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
