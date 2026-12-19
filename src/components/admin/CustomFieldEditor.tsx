import { useEffect, useState } from "react";

import Button from "../ui/Button";

import type { AdminCustomField } from "../../types/admin.types";
import type { ChangeEvent, SubmitEvent } from "react";

interface CustomFieldEditorProps {
  field: AdminCustomField | null;
  onSave: (field: AdminCustomField) => void | Promise<void>;
  onCancel: () => void;
}

const fieldTypes = [
  { value: "text", label: "טקסט קצר" },
  { value: "textarea", label: "טקסט ארוך (תיאור)" },
  { value: "select", label: "בחירה מרובה (רשימה נפתחת)" },
  { value: "checkbox", label: "תיבת סימון (כן/לא)" },
  { value: "number", label: "מספר" },
  { value: "date", label: "תאריך" },
] as const;

export default function CustomFieldEditor({
  field,
  onSave,
  onCancel,
}: CustomFieldEditorProps) {
  const [currentField, setCurrentField] = useState(() =>
    createFieldDraft(field),
  );

  useEffect(() => {
    setCurrentField(createFieldDraft(field));
  }, [field]);

  const updateTextField = (
    name: "name" | "label" | "type" | "placeholder" | "rows",
    value: string,
  ) => {
    setCurrentField((previous) => ({ ...previous, [name]: value }));
  };

  const handleTextChange = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.currentTarget;
    if (
      name === "name" ||
      name === "label" ||
      name === "type" ||
      name === "placeholder" ||
      name === "rows"
    ) {
      updateTextField(name, value);
    }
  };

  const handleBooleanChange = (
    name: "required" | "shareWithPartner",
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    setCurrentField((previous) => ({
      ...previous,
      [name]: event.currentTarget.checked,
    }));
  };

  const handleOptionChange = (index: number, value: string) => {
    setCurrentField((previous) => ({
      ...previous,
      options: previous.options.map((option, optionIndex) =>
        optionIndex === index ? value : option,
      ),
    }));
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentField.label.trim()) {
      window.alert("יש להזין תווית לשדה.");
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(currentField.name)) {
      window.alert(
        "מזהה השדה יכול להכיל רק אותיות באנגלית, מספרים וקווים תחתונים.",
      );
      return;
    }
    void onSave(currentField);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[100000]">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-semibold mb-4 text-orange-800">
          {field ? "עריכת שדה מותאם אישית" : "הוספת שדה מותאם אישית"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="custom-field-label"
              className="block text-sm font-medium text-gray-700"
            >
              תווית השדה (מה שהמשתמש רואה)
            </label>
            <input
              id="custom-field-label"
              type="text"
              name="label"
              value={currentField.label}
              onChange={handleTextChange}
              required
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm p-2"
            />
          </div>
          <div>
            <label
              htmlFor="custom-field-name"
              className="block text-sm font-medium text-gray-700"
            >
              מזהה השדה (באנגלית, ללא רווחים, לדוגמה: `my_custom_field`)
            </label>
            <input
              id="custom-field-name"
              type="text"
              name="name"
              value={currentField.name}
              onChange={handleTextChange}
              required
              disabled={!!field}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm p-2 bg-gray-100 disabled:cursor-not-allowed"
            />
            {field && (
              <p className="text-xs text-gray-500">
                לא ניתן לשנות מזהה של שדה קיים.
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="custom-field-type"
              className="block text-sm font-medium text-gray-700"
            >
              סוג השדה
            </label>
            <select
              id="custom-field-type"
              name="type"
              value={currentField.type}
              onChange={handleTextChange}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm p-2"
            >
              {fieldTypes.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          {currentField.type === "textarea" && (
            <div>
              <label
                htmlFor="custom-field-rows"
                className="block text-sm font-medium text-gray-700"
              >
                מספר שורות (לתיאור)
              </label>
              <input
                id="custom-field-rows"
                type="number"
                name="rows"
                value={currentField.rows}
                onChange={handleTextChange}
                min="1"
                className="mt-1 block w-full border-gray-300 rounded-md shadow-sm p-2"
              />
            </div>
          )}
          {currentField.type === "select" && (
            <div className="space-y-2">
              <p className="block text-sm font-medium text-gray-700">
                אפשרויות (לרשימה נפתחת)
              </p>
              {currentField.options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label={`אפשרות ${index + 1}`}
                    value={option}
                    onChange={(event) =>
                      handleOptionChange(index, event.currentTarget.value)
                    }
                    className="flex-grow border-gray-300 rounded-md shadow-sm p-2"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setCurrentField((previous) => ({
                        ...previous,
                        options: previous.options.filter(
                          (_, optionIndex) => optionIndex !== index,
                        ),
                      }))
                    }
                    className="text-red-500"
                  >
                    מחק
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setCurrentField((previous) => ({
                    ...previous,
                    options: [...previous.options, ""],
                  }))
                }
              >
                הוסף אפשרות
              </Button>
            </div>
          )}
          <div>
            <label
              htmlFor="custom-field-placeholder"
              className="block text-sm font-medium text-gray-700"
            >
              טקסט מציין מקום (Placeholder)
            </label>
            <input
              id="custom-field-placeholder"
              type="text"
              name="placeholder"
              value={currentField.placeholder}
              onChange={handleTextChange}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm p-2"
            />
          </div>
          <div className="flex items-center">
            <input
              id="custom-field-required"
              type="checkbox"
              checked={currentField.required}
              onChange={(event) => handleBooleanChange("required", event)}
              className="h-4 w-4 text-orange-600 border-gray-300 rounded"
            />
            <label
              htmlFor="custom-field-required"
              className="ml-2 block text-sm text-gray-900"
            >
              שדה חובה
            </label>
          </div>
          <div className="flex items-center">
            <input
              id="custom-field-share"
              type="checkbox"
              checked={currentField.shareWithPartner}
              onChange={(event) =>
                handleBooleanChange("shareWithPartner", event)
              }
              className="h-4 w-4 text-orange-600 border-gray-300 rounded"
            />
            <label
              htmlFor="custom-field-share"
              className="ml-2 block text-sm text-gray-900"
            >
              שתף שדה זה עם המשתמש המותאם (פונה/מתנדב)
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              ביטול
            </Button>
            <Button type="submit">שמור שדה</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CustomFieldDraft extends AdminCustomField {
  placeholder: string;
  options: string[];
  rows: number | string;
}
const createFieldDraft = (field: AdminCustomField | null): CustomFieldDraft => {
  const options = field?.options;
  const rows = field?.rows;
  return {
    name: field?.name ?? `custom${Date.now()}`,
    label: field?.label ?? "",
    type: field?.type ?? "text",
    required: field?.required ?? false,
    placeholder:
      typeof field?.placeholder === "string" ? field.placeholder : "",
    shareWithPartner: field?.shareWithPartner ?? false,
    options: Array.isArray(options)
      ? options.filter((option): option is string => typeof option === "string")
      : [],
    rows: typeof rows === "number" || typeof rows === "string" ? rows : 3,
  };
};
