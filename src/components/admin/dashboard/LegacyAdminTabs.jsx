import { memo, useState } from "react";
import { db } from "../../../config/firebaseConfig";
import {
  doc,
  setDoc,
} from "firebase/firestore";
import { Card } from "../../ui/card";
import { CardContent } from "../../ui/CardContent";
import { Button } from "../../ui/button";
import EventCreation from "../event-management/AdminAddEvent";
import { AdminEventList } from "../event-management/AdminEventList";
import CustomAlert from "../../ui/CustomAlert";
import CustomFieldEditor from "../CustomFieldEditor";
import { AdminAnalyticsTab } from "../../analytics/AnalyticsTab";

// Temporary boundary: form customization, event management, and analytics remain here.
function LegacyAdminTabs({ activeTab, data }) {
  const { requesterFormConfig, volunteerFormConfig } = data;
  const [alertMessage, setAlertMessage] = useState(null);
  const [showFieldEditor, setShowFieldEditor] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [editingRoleType, setEditingRoleType] = useState(null);
  const handleToggleHideNote = async () => {
    const newConfig = { ...requesterFormConfig, hideNoteField: !requesterFormConfig.hideNoteField };
    try {
      await setDoc(doc(db, "admin_form_configs", "requester_config"), newConfig);
      setAlertMessage({ message: "הגדרת שדה 'הערה' עודכנה.", type: "success" });
    } catch (error) {
      console.error("Error updating hideNoteField:", error);
      setAlertMessage({ message: "שגיאה בעדכון הגדרת שדה 'הערה'.", type: "error" });
    }
  };
  const openFieldEditorModal = (roleType, field = null) => {
    setEditingRoleType(roleType);
    setEditingField(field);
    setShowFieldEditor(true);
  };
  const handleSaveCustomField = async (fieldData) => {
    const roleConfig = editingRoleType === 'requester' ? requesterFormConfig : volunteerFormConfig;

    if (!editingField && roleConfig.customFields.some(f => f.name === fieldData.name)) {
      setAlertMessage({ message: `שדה עם המזהה '${fieldData.name}' כבר קיים.`, type: "error" });
      return;
    }

    const updatedFields = editingField
      ? roleConfig.customFields.map(f => f.name === editingField.name ? fieldData : f)
      : [...roleConfig.customFields, fieldData];

    const newConfig = { ...roleConfig, customFields: updatedFields };

    try {
      await setDoc(doc(db, "admin_form_configs", `${editingRoleType}_config`), newConfig);

      setAlertMessage({ message: "שדה מותאם אישית נשמר בהצלחה.", type: "success" });
      setShowFieldEditor(false);
      setEditingField(null);
    } catch (error) {
      console.error("Error saving custom field:", error);
      setAlertMessage({ message: "שגיאה בשמירת שדה מותאם אישית.", type: "error" });
    }
  };
  const handleDeleteCustomField = async (roleType, fieldNameToDelete) => {
    if (!window.confirm(`האם אתה בטוח שברצונך למחוק את השדה '${fieldNameToDelete}'?`)) return;

    const roleConfig = roleType === 'requester' ? requesterFormConfig : volunteerFormConfig;

    const updatedFields = roleConfig.customFields.filter(f => f.name !== fieldNameToDelete);
    const newConfig = { ...roleConfig, customFields: updatedFields };

    try {
      await setDoc(doc(db, "admin_form_configs", `${roleType}_config`), newConfig);

      setAlertMessage({ message: "שדה מותאם אישית נמחק.", type: "success" });
    } catch (error) {
      console.error("Error deleting custom field:", error);
      setAlertMessage({ message: "שגיאה במחיקת שדה מותאם אישית.", type: "error" });
    }
  };
  const renderCustomFieldsList = (roleType, fieldsConfig) => (
    fieldsConfig.customFields.map(field => (
      <div key={field.name} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-3 border rounded-md mb-2 bg-gray-50 shadow-sm">
        <div className="flex-grow flex flex-wrap items-center mb-2 sm:mb-0">
          <span className="font-medium text-gray-700">{field.label}</span>
          <span className="text-xs text-gray-500 ml-2">({field.name})</span>
          <span className="text-xs text-gray-500 ml-2">- {field.type}</span>
          {field.required && <span className="text-red-500 text-xs ml-1">*חובה</span>}
          {field.shareWithPartner && <span className="text-xs text-blue-500 ml-2 bg-blue-100 px-1.5 py-0.5 rounded-full border border-blue-200">משותף</span>}
        </div>
        <div className="flex-shrink-0 flex gap-2 self-end sm:self-center">
          <Button variant="outline" size="sm" onClick={() => openFieldEditorModal(roleType, field)} className="text-blue-600 border-blue-300 hover:bg-blue-50">ערוך</Button>
          <Button variant="destructive" size="sm" onClick={() => handleDeleteCustomField(roleType, field.name)} className="bg-red-500 hover:bg-red-600 text-white">מחק</Button>
        </div>
      </div>
    ))
  );
  return (<>{activeTab === 'EventCreation' && <EventCreation />}{activeTab === 'EventList' && <AdminEventList />}{activeTab === "formCustomization" && (
    <Card className="shadow-lg">
      <CardContent className="p-6 space-y-8">
        <h3 className="text-2xl font-bold text-orange-800 text-center border-b pb-4 mb-6">שינוי תנאי הרשמה</h3>
        <div className="p-6 border border-orange-200 rounded-xl bg-orange-50/50 shadow-md">
          <h4 className="text-xl font-semibold text-orange-800 mb-4">טופס פונים</h4>
          <div className="flex items-center mb-6 p-3 bg-white rounded-lg shadow-sm">
            <input type="checkbox" id="hideNoteField" checked={requesterFormConfig.hideNoteField} onChange={handleToggleHideNote} className="h-5 w-5 text-orange-600" />
            <label htmlFor="hideNoteField" className="ml-3 text-md font-medium text-gray-700">הסתר את שדה "משהו מהלב..."</label>
          </div>
          <h5 className="text-lg font-medium text-orange-700 mb-3">שדות מותאמים אישית לפונים:</h5>
          {requesterFormConfig.customFields?.length > 0 ? renderCustomFieldsList('requester', requesterFormConfig) : <p>אין שדות מותאמים.</p>}
          <Button onClick={() => openFieldEditorModal('requester')} className="mt-4 bg-orange-500">הוסף שדה לפונים</Button>
        </div>
        <div className="p-6 border border-blue-200 rounded-xl bg-blue-50/50 shadow-md">
          <h4 className="text-xl font-semibold text-blue-800 mb-4">טופס מתנדבים</h4>
          <h5 className="text-lg font-medium text-blue-700 mb-3">שדות מותאמים אישית למתנדבים:</h5>
          {volunteerFormConfig.customFields?.length > 0 ? renderCustomFieldsList('volunteer', volunteerFormConfig) : <p>אין שדות מותאמים.</p>}
          <Button onClick={() => openFieldEditorModal('volunteer')} className="mt-4 bg-blue-500">הוסף שדה למתנדבים</Button>
        </div>
      </CardContent>
    </Card>
  )}{activeTab === "analytics" && (
    <AdminAnalyticsTab />
  )}{showFieldEditor && <CustomFieldEditor field={editingField} onSave={handleSaveCustomField} onCancel={() => { setShowFieldEditor(false); setEditingField(null); }} />}<CustomAlert message={alertMessage?.message} onClose={() => setAlertMessage(null)} type={alertMessage?.type} /></>);
}

export default memo(LegacyAdminTabs);
