import { useState, useMemo } from "react";
import { parseTranscript, FormState } from "@/lib/parseTranscript";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useDraft } from "@/hooks/useDraft";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Mic, MicOff, MapPin, Copy, Download, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const REQUIRED_FIELDS: (keyof FormState)[] = [
  "projectName", "date", "inspectorCrew", "testPitNumber",
  "addressLocation", "gpsCoordinates", "utilityType", "utilitySize",
  "utilityMaterial", "depthToTop", "surfaceConditions", "excavationMethod",
  "findingsObservations", "safetyConcerns", "photosTaken"
];

export default function Home() {
  const { draft, setDraft, clearDraft } = useDraft({
    transcript: "",
    formState: {
      date: format(new Date(), 'yyyy-MM-dd')
    }
  });

  const [activeFieldId, setActiveFieldId] = useState<keyof FormState | null>(null);

  const handleSpeechResult = (text: string) => {
    if (activeFieldId) {
      updateField(activeFieldId, text);
    } else {
      setDraft(prev => ({ ...prev, transcript: prev.transcript + " " + text }));
    }
  };

  const { isSupported, isRecording, startRecording, stopRecording } = useSpeechRecognition(handleSpeechResult);

  const handleRecordMain = () => {
    setActiveFieldId(null);
    if (isRecording) stopRecording();
    else startRecording();
  };

  const handleRecordField = (fieldId: keyof FormState) => {
    if (isRecording && activeFieldId === fieldId) {
      stopRecording();
      setActiveFieldId(null);
    } else {
      setActiveFieldId(fieldId);
      startRecording();
    }
  };

  const updateField = (field: keyof FormState, value: string) => {
    setDraft(prev => ({
      ...prev,
      formState: { ...prev.formState, [field]: value }
    }));
  };

  const processNotes = () => {
    if (!draft.transcript) return;
    const parsed = parseTranscript(draft.transcript);
    const newFormState = { ...draft.formState };
    let updatedCount = 0;
    for (const [key, value] of Object.entries(parsed)) {
      if (value) {
        // @ts-ignore
        newFormState[key as keyof FormState] = value;
        updatedCount++;
      }
    }
    setDraft(prev => ({ ...prev, formState: newFormState }));
    toast.success(`Updated ${updatedCount} fields from notes.`);
  };

  const getGeoLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        updateField("gpsCoordinates", `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`);
        toast.success("Location acquired");
      },
      () => {
        toast.error("Unable to retrieve your location");
      }
    );
  };

  const completedCount = useMemo(() => {
    return REQUIRED_FIELDS.filter(f => !!draft.formState[f]).length;
  }, [draft.formState]);

  const allRequiredComplete = completedCount === REQUIRED_FIELDS.length;

  const handleClearDraft = () => {
    if (confirm("Are you sure you want to clear the entire draft?")) {
      clearDraft();
      stopRecording();
    }
  };

  const generateReportText = () => {
    const s = draft.formState;
    return `TEST PIT REPORT - ${s.testPitNumber || 'Draft'}
Project: ${s.projectName || ''}
Date: ${s.date || ''}
Inspector/Crew: ${s.inspectorCrew || ''}
Test Pit Number: ${s.testPitNumber || ''}

--- LOCATION ---
Address/Location: ${s.addressLocation || ''}
GPS Coordinates: ${s.gpsCoordinates || ''}

--- UTILITY DETAILS ---
Type: ${s.utilityType || ''}
Size: ${s.utilitySize || ''}
Material: ${s.utilityMaterial || ''}
Depth to Top: ${s.depthToTop || ''}

--- EXCAVATION ---
Surface Conditions: ${s.surfaceConditions || ''}
Excavation Method: ${s.excavationMethod || ''}

--- OBSERVATIONS & SAFETY ---
Findings/Observations: ${s.findingsObservations || ''}
Safety Concerns: ${s.safetyConcerns || ''}
Photos Taken: ${s.photosTaken || ''}

--- ADDITIONAL NOTES ---
${s.additionalNotes || 'N/A'}

* Generated reports must be reviewed for accuracy before submission. *
`;
  };

  const handleCopyReport = () => {
    navigator.clipboard.writeText(generateReportText());
    toast.success("Report copied to clipboard!");
  };

  const handleDownloadReport = () => {
    const blob = new Blob([generateReportText()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `test-pit-report-${draft.formState.testPitNumber || 'draft'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const FieldWrapper = ({ id, label, required, children }: { id: keyof FormState, label: string, required?: boolean, children: React.ReactNode }) => {
    const val = draft.formState[id];
    const isCompleted = !!val;
    const isFieldRecording = isRecording && activeFieldId === id;

    return (
      <div className="mb-6 bg-card border-card-border border rounded-md p-4 shadow-sm relative overflow-hidden">
        {isFieldRecording && (
          <div className="absolute inset-0 bg-primary/10 border-l-4 border-primary pointer-events-none" />
        )}
        <div className="flex items-start justify-between mb-2">
          <div className="flex flex-col gap-1">
            <Label className="text-base font-bold flex items-center gap-2">
              {label}
              {required && (
                isCompleted ? 
                <span className="text-green-600 flex items-center text-xs"><CheckCircle2 className="w-3 h-3 mr-1"/> Complete</span> :
                <span className="text-destructive flex items-center text-xs"><AlertCircle className="w-3 h-3 mr-1"/> Needs Info *</span>
              )}
            </Label>
          </div>
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => handleRecordField(id)}
            className={isFieldRecording ? "bg-primary text-black border-primary animate-pulse" : ""}
          >
            {isFieldRecording ? <Mic className="w-5 h-5" /> : <MicOff className="w-4 h-4 text-muted-foreground" />}
          </Button>
        </div>
        <div className="relative z-10">
          {children}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[100dvh] w-full bg-gray-100 flex flex-col items-center">
      {/* HEADER */}
      <header className="w-full bg-black text-white p-4 flex justify-between items-center sticky top-0 z-50 shadow-md">
        <h1 className="font-black text-xl tracking-wider">FORMVOICE</h1>
        <Button variant="ghost" size="sm" onClick={handleClearDraft} className="text-gray-300 hover:text-white border-gray-700 hover:bg-gray-800">
          <Trash2 className="w-4 h-4 mr-2" />
          Clear Draft
        </Button>
      </header>

      <main className="w-full max-w-lg p-4 flex flex-col gap-8 pb-32">

        {!isSupported && (
          <div className="bg-red-100 text-red-800 p-4 rounded border border-red-300">
            <strong>Speech Recognition Not Supported</strong>
            <p className="text-sm mt-1">Your browser does not support the Web Speech API. Please type manually.</p>
          </div>
        )}

        {/* SECTION 1: RECORD */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-black text-white rounded-full w-8 h-8 flex items-center justify-center font-bold">1</div>
            <h2 className="text-2xl font-black">Record Report</h2>
          </div>
          
          <Button 
            size="lg" 
            onClick={handleRecordMain}
            className={`h-24 text-xl font-bold transition-all shadow-md active:scale-95 ${
              isRecording && !activeFieldId 
                ? "bg-red-600 hover:bg-red-700 text-white animate-pulse" 
                : "bg-primary hover:bg-primary/90 text-black border-b-4 border-yellow-600"
            }`}
          >
            <Mic className={`w-8 h-8 mr-3 ${isRecording && !activeFieldId ? "animate-bounce" : ""}`} />
            {isRecording && !activeFieldId ? "Recording... Tap to Stop" : "Record Full Report"}
          </Button>
        </section>

        {/* SECTION 2: REVIEW */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-black text-white rounded-full w-8 h-8 flex items-center justify-center font-bold">2</div>
            <h2 className="text-2xl font-black">Review Notes</h2>
          </div>
          <Card className="border-gray-300 shadow-sm">
            <CardContent className="p-4 flex flex-col gap-3">
              <Textarea 
                value={draft.transcript}
                onChange={e => setDraft(prev => ({...prev, transcript: e.target.value}))}
                placeholder="Spoken notes will appear here..."
                className="min-h-[120px] text-base resize-y font-medium bg-gray-50 border-gray-300"
              />
              <Button onClick={processNotes} variant="secondary" className="w-full font-bold border border-gray-300 bg-white hover:bg-gray-50 text-black">
                Process Notes Into Fields
              </Button>
            </CardContent>
          </Card>
        </section>

        {/* SECTION 3: FIELDS */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-black text-white rounded-full w-8 h-8 flex items-center justify-center font-bold">3</div>
            <h2 className="text-2xl font-black">Complete Fields</h2>
          </div>
          
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-300 mb-2 sticky top-[72px] z-40">
            <div className="flex justify-between text-sm font-bold mb-2">
              <span>{completedCount} of {REQUIRED_FIELDS.length} required complete</span>
              <span>{Math.round((completedCount/REQUIRED_FIELDS.length)*100)}%</span>
            </div>
            <Progress value={(completedCount/REQUIRED_FIELDS.length)*100} className="h-3" />
          </div>

          <div className="flex flex-col gap-2">
            <FieldWrapper id="projectName" label="Project Name" required>
              <Input value={draft.formState.projectName || ''} onChange={e => updateField('projectName', e.target.value)} className="text-lg py-6" placeholder="e.g. Main St Upgrade" />
            </FieldWrapper>

            <FieldWrapper id="date" label="Date" required>
              <Input type="date" value={draft.formState.date || ''} onChange={e => updateField('date', e.target.value)} className="text-lg py-6" />
            </FieldWrapper>

            <FieldWrapper id="inspectorCrew" label="Inspector / Crew" required>
              <Input value={draft.formState.inspectorCrew || ''} onChange={e => updateField('inspectorCrew', e.target.value)} className="text-lg py-6" />
            </FieldWrapper>

            <FieldWrapper id="testPitNumber" label="Test Pit Number" required>
              <Input value={draft.formState.testPitNumber || ''} onChange={e => updateField('testPitNumber', e.target.value)} className="text-lg py-6" />
            </FieldWrapper>

            <FieldWrapper id="addressLocation" label="Address / Location" required>
              <Input value={draft.formState.addressLocation || ''} onChange={e => updateField('addressLocation', e.target.value)} className="text-lg py-6" />
            </FieldWrapper>

            <FieldWrapper id="gpsCoordinates" label="GPS Coordinates" required>
              <div className="flex gap-2">
                <Input value={draft.formState.gpsCoordinates || ''} onChange={e => updateField('gpsCoordinates', e.target.value)} className="text-lg py-6" placeholder="Lat, Lng" />
                <Button variant="outline" className="h-auto px-4 border-gray-400" onClick={getGeoLocation} title="Use My Location">
                  <MapPin className="w-5 h-5" />
                </Button>
              </div>
            </FieldWrapper>

            <FieldWrapper id="utilityType" label="Utility Type" required>
              <Select value={draft.formState.utilityType || ''} onValueChange={v => updateField('utilityType', v)}>
                <SelectTrigger className="text-lg py-6 bg-white"><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  {["Water", "Gas", "Electric", "Sewer", "Storm", "Telecom", "Other"].map(o => (
                    <SelectItem key={o} value={o} className="text-lg py-3">{o}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldWrapper>

            <FieldWrapper id="utilitySize" label="Utility Size" required>
              <Input value={draft.formState.utilitySize || ''} onChange={e => updateField('utilitySize', e.target.value)} className="text-lg py-6" placeholder="e.g. 8 inch" />
            </FieldWrapper>

            <FieldWrapper id="utilityMaterial" label="Utility Material" required>
              <Select value={draft.formState.utilityMaterial || ''} onValueChange={v => updateField('utilityMaterial', v)}>
                <SelectTrigger className="text-lg py-6 bg-white"><SelectValue placeholder="Select material" /></SelectTrigger>
                <SelectContent>
                  {["Ductile Iron", "Cast Iron", "PVC", "HDPE", "Copper", "Steel", "Concrete", "Other"].map(o => (
                    <SelectItem key={o} value={o} className="text-lg py-3">{o}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldWrapper>

            <FieldWrapper id="depthToTop" label="Depth to Top of Utility" required>
              <Input value={draft.formState.depthToTop || ''} onChange={e => updateField('depthToTop', e.target.value)} className="text-lg py-6" placeholder="e.g. 4 feet 6 inches" />
            </FieldWrapper>

            <FieldWrapper id="surfaceConditions" label="Surface Conditions" required>
              <Input value={draft.formState.surfaceConditions || ''} onChange={e => updateField('surfaceConditions', e.target.value)} className="text-lg py-6" placeholder="e.g. Asphalt, Dirt" />
            </FieldWrapper>

            <FieldWrapper id="excavationMethod" label="Excavation Method" required>
              <Select value={draft.formState.excavationMethod || ''} onValueChange={v => updateField('excavationMethod', v)}>
                <SelectTrigger className="text-lg py-6 bg-white"><SelectValue placeholder="Select method" /></SelectTrigger>
                <SelectContent>
                  {["Vac Truck", "Hydro Excavation", "Hand Dig", "Mechanical", "Other"].map(o => (
                    <SelectItem key={o} value={o} className="text-lg py-3">{o}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldWrapper>

            <FieldWrapper id="findingsObservations" label="Findings / Observations" required>
              <Textarea value={draft.formState.findingsObservations || ''} onChange={e => updateField('findingsObservations', e.target.value)} className="text-lg py-3 min-h-[100px]" />
            </FieldWrapper>

            <FieldWrapper id="safetyConcerns" label="Safety Concerns" required>
              <Textarea value={draft.formState.safetyConcerns || ''} onChange={e => updateField('safetyConcerns', e.target.value)} className="text-lg py-3 min-h-[100px]" />
            </FieldWrapper>

            <FieldWrapper id="photosTaken" label="Photos Taken" required>
              <RadioGroup value={draft.formState.photosTaken || ''} onValueChange={v => updateField('photosTaken', v)} className="flex gap-6 mt-2">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="Yes" id="r-yes" className="w-6 h-6 border-2 border-gray-400 text-primary" />
                  <Label htmlFor="r-yes" className="text-lg font-bold">Yes</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="No" id="r-no" className="w-6 h-6 border-2 border-gray-400 text-primary" />
                  <Label htmlFor="r-no" className="text-lg font-bold">No</Label>
                </div>
              </RadioGroup>
            </FieldWrapper>

            <FieldWrapper id="additionalNotes" label="Additional Notes (Optional)">
              <Textarea value={draft.formState.additionalNotes || ''} onChange={e => updateField('additionalNotes', e.target.value)} className="text-lg py-3 min-h-[100px]" />
            </FieldWrapper>
          </div>
        </section>

        {/* SECTION 4: GENERATE */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-black text-white rounded-full w-8 h-8 flex items-center justify-center font-bold">4</div>
            <h2 className="text-2xl font-black">Generate Report</h2>
          </div>
          
          <Button 
            size="lg" 
            disabled={!allRequiredComplete}
            className="h-20 text-xl font-bold bg-black text-primary hover:bg-gray-900 border-b-4 border-gray-800 disabled:bg-gray-300 disabled:text-gray-500 disabled:border-gray-300 transition-all shadow-md"
          >
            {allRequiredComplete ? "Report Ready" : "Complete required fields first"}
          </Button>

          {allRequiredComplete && (
            <Card className="mt-4 border-gray-300 bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="bg-gray-50 p-4 border border-gray-200 rounded font-mono text-sm whitespace-pre-wrap mb-4 overflow-x-auto">
                  {generateReportText()}
                </div>
                
                <div className="text-sm font-bold text-center text-red-600 mb-6 px-2 border-2 border-red-600 py-2 rounded uppercase tracking-wide">
                  Generated reports must be reviewed for accuracy before submission.
                </div>

                <div className="flex gap-3">
                  <Button onClick={handleCopyReport} variant="outline" className="flex-1 font-bold border-2 border-black text-black">
                    <Copy className="w-4 h-4 mr-2" /> Copy
                  </Button>
                  <Button onClick={handleDownloadReport} className="flex-1 font-bold bg-black text-white hover:bg-gray-800">
                    <Download className="w-4 h-4 mr-2" /> Download .txt
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </section>

      </main>
    </div>
  );
}
