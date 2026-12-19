import Button from "../../ui/Button";
import Card from "../../ui/card";
import CardContent from "../../ui/CardContent";
import CustomAlert from "../../ui/CustomAlert";
import CustomFieldEditor from "../CustomFieldEditor";

import { useFormCustomization } from "../../../hooks/useFormCustomization";

import type {
  AdminCustomField,
  AdminFormConfig,
  PersonRole,
} from "../../../types/admin.types";

interface FormCustomizationTabProps {
  requesterFormConfig: AdminFormConfig;
  volunteerFormConfig: AdminFormConfig;
}

export default function FormCustomizationTab({
  requesterFormConfig,
  volunteerFormConfig,
}: FormCustomizationTabProps) {
  const customization = useFormCustomization({
    requesterFormConfig,
    volunteerFormConfig,
  });
  const openNewFieldEditor = (role: PersonRole) =>
    customization.openFieldEditor(role);
  const openExistingFieldEditor = (role: PersonRole, field: AdminCustomField) =>
    customization.openFieldEditor(role, field);

  return (
    <>
      <Card className="shadow-lg">
        <CardContent>
          <div className="p-6 space-y-8">
            <h3 className="text-2xl font-bold text-orange-800 text-center border-b pb-4 mb-6">
              שינוי תנאי הרשמה
            </h3>
            <ApplicationForm
              requesterFormConfig={requesterFormConfig}
              customization={customization}
              openExistingFieldEditor={openExistingFieldEditor}
              openNewFieldEditor={openNewFieldEditor}
            />
            <VolunteerForm
              volunteerFormConfig={volunteerFormConfig}
              customization={customization}
              openExistingFieldEditor={openExistingFieldEditor}
              openNewFieldEditor={openNewFieldEditor}
            />
          </div>
        </CardContent>
      </Card>
      {customization.isFieldEditorOpen && (
        <CustomFieldEditor
          field={customization.editingField}
          onSave={customization.saveCustomField}
          onCancel={customization.closeFieldEditor}
        />
      )}
      <CustomAlert
        message={customization.alert?.message}
        onClose={customization.clearAlert}
        type={customization.alert?.type}
      />
    </>
  );
}
interface ApplicationFormProps {
  requesterFormConfig: AdminFormConfig;
  customization: ReturnType<typeof useFormCustomization>;
  openExistingFieldEditor: (role: PersonRole, field: AdminCustomField) => void;
  openNewFieldEditor: (role: PersonRole) => void;
}
const ApplicationForm = ({
  requesterFormConfig,
  customization,
  openExistingFieldEditor,
  openNewFieldEditor,
}: ApplicationFormProps) => {
  return (
    <div className="p-6 border border-orange-200 rounded-xl bg-orange-50/50 shadow-md">
      <h4 className="text-xl font-semibold text-orange-800 mb-4">טופס פונים</h4>
      <div className="flex items-center mb-6 p-3 bg-white rounded-lg shadow-sm">
        <input
          type="checkbox"
          id="hideNoteField"
          checked={requesterFormConfig.hideNoteField}
          onChange={customization.toggleHideNote}
          className="h-5 w-5 text-orange-600"
        />
        <label
          htmlFor="hideNoteField"
          className="ml-3 text-md font-medium text-gray-700"
        >
          הסתר את שדה "משהו מהלב..."
        </label>
      </div>
      <h5 className="text-lg font-medium text-orange-700 mb-3">
        שדות מותאמים אישית לפונים:
      </h5>
      <CustomFieldsList
        role="requester"
        fields={requesterFormConfig.customFields}
        onEdit={openExistingFieldEditor}
        onDelete={customization.deleteCustomField}
      />
      <Button
        onClick={() => openNewFieldEditor("requester")}
        className="mt-4 bg-orange-500"
      >
        הוסף שדה לפונים
      </Button>
    </div>
  );
};

interface VolunteerFormProps extends Omit<
  ApplicationFormProps,
  "requesterFormConfig"
> {
  volunteerFormConfig: AdminFormConfig;
}

const VolunteerForm = ({
  volunteerFormConfig,
  customization,
  openExistingFieldEditor,
  openNewFieldEditor,
}: VolunteerFormProps) => {
  return (
    <div className="p-6 border border-blue-200 rounded-xl bg-blue-50/50 shadow-md">
      <h4 className="text-xl font-semibold text-blue-800 mb-4">טופס מתנדבים</h4>
      <h5 className="text-lg font-medium text-blue-700 mb-3">
        שדות מותאמים אישית למתנדבים:
      </h5>
      <CustomFieldsList
        role="volunteer"
        fields={volunteerFormConfig.customFields}
        onEdit={openExistingFieldEditor}
        onDelete={customization.deleteCustomField}
      />
      <Button
        onClick={() => openNewFieldEditor("volunteer")}
        className="mt-4 bg-blue-500"
      >
        הוסף שדה למתנדבים
      </Button>
    </div>
  );
};

const CustomFieldsList = ({
  role,
  fields,
  onEdit,
  onDelete,
}: {
  role: PersonRole;
  fields: AdminCustomField[];
  onEdit: (role: PersonRole, field: AdminCustomField) => void;
  onDelete: (role: PersonRole, fieldName: string) => void;
}) => {
  if (fields.length === 0) return <p>אין שדות מותאמים.</p>;

  return fields.map((field) => (
    <div
      key={field.name}
      className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-3 border rounded-md mb-2 bg-gray-50 shadow-sm"
    >
      <div className="flex-grow flex flex-wrap items-center mb-2 sm:mb-0">
        <span className="font-medium text-gray-700">{field.label}</span>
        <span className="text-xs text-gray-500 ml-2">({field.name})</span>
        <span className="text-xs text-gray-500 ml-2">- {field.type}</span>
        {field.required && (
          <span className="text-red-500 text-xs ml-1">*חובה</span>
        )}
        {field.shareWithPartner && (
          <span className="text-xs text-blue-500 ml-2 bg-blue-100 px-1.5 py-0.5 rounded-full border border-blue-200">
            משותף
          </span>
        )}
      </div>
      <div className="flex-shrink-0 flex gap-2 self-end sm:self-center">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onEdit(role, field)}
          className="text-blue-600 border-blue-300 hover:bg-blue-50"
        >
          ערוך
        </Button>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => onDelete(role, field.name)}
          className="bg-red-500 hover:bg-red-600 text-white"
        >
          מחק
        </Button>
      </div>
    </div>
  ));
};
