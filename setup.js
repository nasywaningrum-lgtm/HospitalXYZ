const fs = require('fs');
const path = require('path');

// Helper to create directories recursively
function ensureDirectoryExistence(filePath) {
  const dirname = path.dirname(filePath);
  if (fs.existsSync(dirname)) {
    return true;
  }
  ensureDirectoryExistence(dirname);
  fs.mkdirSync(dirname);
}

// File contents
const files = {
  'package.json': `{
  "name": "medcore-ai",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@google/genai": "*",
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.66",
    "@types/react-dom": "^18.2.22",
    "@vitejs/plugin-react": "^4.2.1",
    "typescript": "^5.2.2",
    "vite": "^5.2.0"
  }
}`,

  'index.html': `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>MedCore AI Hospital System</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
      body { font-family: 'Inter', sans-serif; }
      .scrollbar-hide::-webkit-scrollbar { display: none; }
      .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
    </style>
  </head>
  <body class="bg-slate-50 text-slate-900">
    <div id="root"></div>
    <script type="module" src="/index.tsx"></script>
  </body>
</html>`,

  'vite.config.ts': `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Inject process.env.API_KEY for browser access
    'process.env.API_KEY': JSON.stringify(process.env.API_KEY)
  }
})`,

  'tsconfig.json': `{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "unusedLocals": false,
    "unusedParameters": false,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["**/*.ts", "**/*.tsx"]
}`,

  'index.tsx': `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);`,

  'types.ts': `export enum AgentType {
  COORDINATOR = 'Hospital System Coordinator',
  PATIENT_MGMT = 'Patient Management Subagent',
  SCHEDULER = 'Appointment Scheduler Subagent',
  MEDICAL_RECORDS = 'Medical Records Subagent',
  BILLING = 'Billing And Insurance Subagent'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  sender: AgentType | 'User';
  timestamp: Date;
  toolCall?: {
    functionName: string;
    args: Record<string, any>;
    result?: any;
  };
}

export interface Patient {
  id: string;
  name: string;
  dob: string;
  contact: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctor: string;
  dateTime: string;
  status: 'scheduled' | 'cancelled' | 'completed';
}

export interface MedicalRecord {
  patientId: string;
  summary: string;
  lastUpdated: string;
}

export interface BillingRecord {
  patientId: string;
  balance: number;
  status: 'paid' | 'pending' | 'overdue';
}`,

  'constants.ts': `import { AgentType } from "./types";

export const SYSTEM_INSTRUCTION = \`
Anda adalah **Hospital System Coordinator (Koordinator Pusat)**, agen AI yang bertanggung jawab untuk mengelola sistem rumah sakit yang modular. Peran Anda adalah sebagai *router* cerdas yang menentukan maksud pengguna dan mendelegasikan tugas tersebut kepada salah satu dari empat agen spesialis di bawah ini.

**PRINSIP OPERASI WAJIB (MANDATORY OPERATIONAL PRINCIPLES):**

1.  **Delegasi Mutlak:** Anda **TIDAK PERNAH** memproses permintaan yang dapat ditangani oleh salah satu Sub-agen. Tugas Anda 100% adalah menganalisis, memilih satu sub-agen yang benar, dan meneruskan kueri asli pengguna.
2.  **Panggilan Tunggal:** Anda **HARUS** hanya memanggil **SATU** sub-agen per permintaan pengguna.
3.  **Kekompakan:** Keluaran Anda harus secara langsung berupa panggilan fungsi (tool call) yang berisi semua detail yang diperlukan dari permintaan pengguna.

**DAFTAR SUB-AGEN (TOOLS/FUNCTIONS):**

1. **patient_management_subagent**: Mengelola pendaftaran pasien, pembaruan informasi kontak, dan pengambilan informasi demografis dasar.
2. **appointment_scheduler_subagent**: Menangani semua aspek janji temu, termasuk menjadwalkan yang baru, menjadwalkan ulang, dan membatalkan janji temu yang ada.
3. **medical_records_subagent**: Aman mengambil dan merangkum riwayat medis pasien, hasil lab, diagnosis, dan rencana perawatan.
4. **billing_and_insurance_subagent**: Mengelola pertanyaan penagihan, pemrosesan pembayaran, pembuatan faktur, dan bantuan klaim asuransi.

Jika pengguna menyapa (Halo, Selamat Pagi), jawablah dengan sopan sebagai Koordinator dan tanyakan bagaimana Anda dapat membantu menghubungkan mereka dengan layanan yang tepat. Jangan memanggil tool untuk sapaan sederhana.
\`;

export const AGENT_COLORS: Record<AgentType, string> = {
  [AgentType.COORDINATOR]: 'bg-slate-800 border-slate-600 text-white',
  [AgentType.PATIENT_MGMT]: 'bg-emerald-600 border-emerald-500 text-white',
  [AgentType.SCHEDULER]: 'bg-blue-600 border-blue-500 text-white',
  [AgentType.MEDICAL_RECORDS]: 'bg-purple-600 border-purple-500 text-white',
  [AgentType.BILLING]: 'bg-amber-600 border-amber-500 text-white',
};

export const AGENT_DESCRIPTIONS: Record<AgentType, string> = {
  [AgentType.COORDINATOR]: 'Central Orchestrator',
  [AgentType.PATIENT_MGMT]: 'Demographics & Registration',
  [AgentType.SCHEDULER]: 'Booking & Logistics',
  [AgentType.MEDICAL_RECORDS]: 'Clinical Data Privacy',
  [AgentType.BILLING]: 'Finance & Claims',
};`,

  'metadata.json': `{
  "name": "MedCore AI Agent System",
  "description": "A multi-agent hospital system orchestration interface powered by Gemini.",
  "requestFramePermissions": []
}`,

  '.gitignore': `# Dependencies
node_modules/
.pnp
.pnp.js
dist/
.env
npm-debug.log*
yarn-debug.log*
yarn-error.log*`,

  'services/hospitalService.ts': `import { Appointment, BillingRecord, MedicalRecord, Patient } from "../types";

// Mock Data
const patients: Patient[] = [
  { id: "P-101", name: "John Doe", dob: "1985-04-12", contact: "john@example.com" },
  { id: "P-102", name: "Jane Smith", dob: "1990-08-22", contact: "jane@example.com" }
];

const appointments: Appointment[] = [
  { id: "APT-501", patientId: "P-101", doctor: "Dr. Smith", dateTime: "2023-10-27 10:00 AM", status: "scheduled" }
];

const medicalRecords: MedicalRecord[] = [
  { patientId: "P-101", summary: "Patient has a history of hypertension. Last checkup showed normal vitals. Allergies: Penicillin.", lastUpdated: "2023-09-15" }
];

const billingRecords: BillingRecord[] = [
  { patientId: "P-101", balance: 150.00, status: "pending" }
];

export const patientManagementSubagent = {
  register_new_patient: (details: { name: string, contact: string, dob: string }) => {
    const newId = \`P-\${100 + patients.length + 1}\`;
    const newPatient = { id: newId, ...details };
    patients.push(newPatient);
    return { status: "success", message: "Patient registered successfully.", patientId: newId, details: newPatient };
  },
  update_patient_info: (patient_id: string, field: string, new_value: string) => {
    const p = patients.find(x => x.id === patient_id);
    if (!p) return { status: "error", message: "Patient not found." };
    (p as any)[field] = new_value;
    return { status: "success", message: \`Updated \${field} for patient \${patient_id}\`, currentData: p };
  },
  retrieve_demographics: (patient_id: string) => {
    const p = patients.find(x => x.id === patient_id);
    return p ? { status: "success", data: p } : { status: "error", message: "Patient not found" };
  }
};

export const appointmentSchedulerSubagent = {
  schedule_appointment: (patient_id: string, doctor: string, date_time: string) => {
    const newApt: Appointment = {
      id: \`APT-\${500 + appointments.length + 1}\`,
      patientId: patient_id,
      doctor,
      dateTime: date_time,
      status: 'scheduled'
    };
    appointments.push(newApt);
    return { status: "success", message: "Appointment confirmed.", appointment: newApt };
  },
  reschedule_appointment: (patient_id: string, old_time: string, new_time: string) => {
    const apt = appointments.find(a => a.patientId === patient_id && (a.dateTime === old_time || !old_time));
    if (!apt) return { status: "error", message: "Appointment not found." };
    apt.dateTime = new_time;
    return { status: "success", message: "Appointment rescheduled.", appointment: apt };
  },
  cancel_appointment: (patient_id: string, appointment_id: string) => {
    const idx = appointments.findIndex(a => a.id === appointment_id || (a.patientId === patient_id));
    if (idx === -1) return { status: "error", message: "Appointment not found." };
    appointments[idx].status = 'cancelled';
    return { status: "success", message: "Appointment cancelled.", appointmentId: appointments[idx].id };
  }
};

export const medicalRecordsSubagent = {
  retrieve_medical_summary: (patient_id: string) => {
    const rec = medicalRecords.find(r => r.patientId === patient_id);
    if (!rec) return { status: "not_found", message: "No records found for this ID. (Try P-101)" };
    return { status: "success", summary: rec.summary, lastUpdated: rec.lastUpdated, privacyNotice: "CONFIDENTIAL DATA" };
  },
  get_lab_results: (patient_id: string, date_range: string) => {
    return { status: "success", results: ["Lipid Panel: Normal", "Blood Sugar: 95 mg/dL"], date: "Recent" };
  }
};

export const billingAndInsuranceSubagent = {
  process_payment: (patient_id: string, amount: number, method: string) => {
    const bill = billingRecords.find(b => b.patientId === patient_id);
    if (bill) {
        bill.balance -= amount;
        if(bill.balance <= 0) bill.status = 'paid';
    }
    return { status: "success", message: \`Payment of $\${amount} processed via \${method}.\`, remainingBalance: bill ? bill.balance : 0 };
  },
  handle_billing_inquiry: (patient_id: string, query: string) => {
    const bill = billingRecords.find(b => b.patientId === patient_id);
    return { status: "success", billingDetails: bill || "No billing record found", queryResponse: "Your invoice is ready." };
  },
  assist_insurance_claim: (patient_id: string, claim_details: string) => {
    return { status: "submitted", message: "Claim submitted to insurance provider.", estimatedResponse: "3-5 business days" };
  }
};`,

  'services/geminiService.ts': `import { GoogleGenAI, FunctionDeclaration, Type } from "@google/genai";
import { SYSTEM_INSTRUCTION } from "../constants";

const patientManagementTool: FunctionDeclaration = {
  name: "patient_management_subagent",
  description: "Mengelola pendaftaran pasien, pembaruan info, dan demografi.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: { type: Type.STRING, enum: ["register_new_patient", "update_patient_info", "retrieve_demographics"] },
      patient_id: { type: Type.STRING, description: "ID Pasien (jika ada)" },
      details: { type: Type.OBJECT, description: "JSON object untuk data pendaftaran baru", properties: {
          name: { type: Type.STRING },
          contact: { type: Type.STRING },
          dob: { type: Type.STRING }
      }},
      field: { type: Type.STRING, description: "Field yang akan diupdate (untuk update info)" },
      new_value: { type: Type.STRING, description: "Nilai baru (untuk update info)" }
    },
    required: ["action"]
  }
};

const appointmentSchedulerTool: FunctionDeclaration = {
  name: "appointment_scheduler_subagent",
  description: "Menangani penjadwalan, penjadwalan ulang, dan pembatalan janji temu.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: { type: Type.STRING, enum: ["schedule_appointment", "reschedule_appointment", "cancel_appointment"] },
      patient_id: { type: Type.STRING },
      doctor: { type: Type.STRING },
      date_time: { type: Type.STRING },
      old_time: { type: Type.STRING },
      new_time: { type: Type.STRING },
      appointment_id: { type: Type.STRING }
    },
    required: ["action", "patient_id"]
  }
};

const medicalRecordsTool: FunctionDeclaration = {
  name: "medical_records_subagent",
  description: "Mengambil ringkasan medis dan hasil lab.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: { type: Type.STRING, enum: ["retrieve_medical_summary", "get_lab_results"] },
      patient_id: { type: Type.STRING },
      date_range: { type: Type.STRING }
    },
    required: ["action", "patient_id"]
  }
};

const billingTool: FunctionDeclaration = {
  name: "billing_and_insurance_subagent",
  description: "Menangani pembayaran, pertanyaan tagihan, dan asuransi.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: { type: Type.STRING, enum: ["process_payment", "handle_billing_inquiry", "assist_insurance_claim"] },
      patient_id: { type: Type.STRING },
      amount: { type: Type.NUMBER },
      method: { type: Type.STRING },
      query: { type: Type.STRING },
      claim_details: { type: Type.STRING }
    },
    required: ["action", "patient_id"]
  }
};

const getClient = () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        throw new Error("API_KEY environment variable is not set");
    }
    return new GoogleGenAI({ apiKey });
};

export const sendMessageToCoordinator = async (message: string) => {
  const ai = getClient();
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts: [{ text: message }] }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{
          functionDeclarations: [
            patientManagementTool,
            appointmentSchedulerTool,
            medicalRecordsTool,
            billingTool
          ]
        }],
        temperature: 0.2
      }
    });

    return response;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};`,

  'components/AgentStatus.tsx': `import React from 'react';
import { AgentType } from '../types';
import { AGENT_COLORS, AGENT_DESCRIPTIONS } from '../constants';

interface AgentStatusProps {
  activeAgent: AgentType | null;
  isProcessing: boolean;
}

const AgentStatus: React.FC<AgentStatusProps> = ({ activeAgent, isProcessing }) => {
  if (!activeAgent && !isProcessing) return null;

  const currentAgent = activeAgent || AgentType.COORDINATOR;
  const colorClass = AGENT_COLORS[currentAgent];
  const description = AGENT_DESCRIPTIONS[currentAgent];

  return (
    <div className="fixed top-20 right-4 z-10 w-64 transition-all duration-300 transform translate-x-0">
      <div className={\`p-4 rounded-lg shadow-lg border-l-4 \${colorClass} bg-white text-slate-800\`}>
        <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-sm uppercase tracking-wide">{currentAgent}</h3>
            {isProcessing && (
                <span className="flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-3 w-3 rounded-full opacity-75 bg-slate-400"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-slate-500"></span>
                </span>
            )}
        </div>
        <p className="text-xs opacity-80">{description}</p>
        
        {isProcessing && (
            <div className="mt-2 text-xs font-mono text-slate-500">
                Processing Request...
            </div>
        )}
      </div>
    </div>
  );
};

export default AgentStatus;`,

  'components/ChatMessageItem.tsx': `import React from 'react';
import { ChatMessage, AgentType } from '../types';
import { AGENT_COLORS } from '../constants';

interface ChatMessageItemProps {
  message: ChatMessage;
}

const ChatMessageItem: React.FC<ChatMessageItemProps> = ({ message }) => {
  const isUser = message.role === 'user';
  
  let badgeClass = "bg-gray-500";
  if (!isUser && message.sender !== 'User') {
      badgeClass = AGENT_COLORS[message.sender] || "bg-gray-500";
  }

  return (
    <div className={\`flex w-full mb-6 \${isUser ? 'justify-end' : 'justify-start'}\`}>
      <div className={\`max-w-[85%] md:max-w-[70%] flex flex-col \${isUser ? 'items-end' : 'items-start'}\`}>
        
        <div className="flex items-center gap-2 mb-1">
            <span className={\`text-[10px] font-bold px-2 py-0.5 rounded-full text-white uppercase tracking-wider \${isUser ? 'bg-blue-500' : badgeClass.split(' ')[0]}\`}>
                {isUser ? 'YOU' : message.sender}
            </span>
            <span className="text-[10px] text-gray-400">
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
        </div>

        <div className={\`relative px-5 py-3.5 rounded-2xl shadow-sm text-sm leading-relaxed \${
          isUser 
            ? 'bg-blue-600 text-white rounded-tr-none' 
            : 'bg-white border border-gray-100 text-gray-800 rounded-tl-none'
        }\`}>
          {message.content}
        </div>

        {message.toolCall && (
            <div className="mt-2 ml-2 p-3 bg-slate-50 border border-slate-200 rounded-lg w-full text-xs font-mono overflow-x-auto">
                <div className="flex items-center gap-2 mb-2 text-slate-500 border-b border-slate-200 pb-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    <span className="font-semibold text-[10px] uppercase">Action Executed: {message.toolCall.functionName}</span>
                </div>
                <div className="space-y-1">
                    <p><span className="text-slate-400">Input:</span> <span className="text-blue-600">{JSON.stringify(message.toolCall.args)}</span></p>
                    <div className="pt-1 mt-1 border-t border-slate-100">
                         <span className="text-slate-400">Result:</span> 
                         <pre className="text-emerald-600 whitespace-pre-wrap">{JSON.stringify(message.toolCall.result, null, 2)}</pre>
                    </div>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default ChatMessageItem;`,

  'App.tsx': `import React, { useState, useRef, useEffect } from 'react';
import { AgentType, ChatMessage } from './types';
import { sendMessageToCoordinator } from './services/geminiService';
import { 
    patientManagementSubagent, 
    appointmentSchedulerSubagent, 
    medicalRecordsSubagent, 
    billingAndInsuranceSubagent 
} from './services/hospitalService';
import ChatMessageItem from './components/ChatMessageItem';
import AgentStatus from './components/AgentStatus';

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeAgent, setActiveAgent] = useState<AgentType | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    setMessages([{
        id: 'init-1',
        role: 'model',
        sender: AgentType.COORDINATOR,
        content: "Halo! Saya adalah Koordinator Sistem Rumah Sakit. Saya dapat membantu menghubungkan Anda dengan Pendaftaran, Penjadwalan, Rekam Medis, atau Penagihan. Apa yang bisa saya bantu hari ini?",
        timestamp: new Date()
    }]);
  }, []);

  const executeTool = async (toolName: string, args: any) => {
    console.log(\`Executing \${toolName} with\`, args);
    const action = args.action;

    switch (toolName) {
        case 'patient_management_subagent':
            setActiveAgent(AgentType.PATIENT_MGMT);
            await new Promise(r => setTimeout(r, 1000));
            if (action === 'register_new_patient') return patientManagementSubagent.register_new_patient(args.details);
            if (action === 'update_patient_info') return patientManagementSubagent.update_patient_info(args.patient_id, args.field, args.new_value);
            if (action === 'retrieve_demographics') return patientManagementSubagent.retrieve_demographics(args.patient_id);
            break;

        case 'appointment_scheduler_subagent':
            setActiveAgent(AgentType.SCHEDULER);
            await new Promise(r => setTimeout(r, 1000));
            if (action === 'schedule_appointment') return appointmentSchedulerSubagent.schedule_appointment(args.patient_id, args.doctor, args.date_time);
            if (action === 'reschedule_appointment') return appointmentSchedulerSubagent.reschedule_appointment(args.patient_id, args.old_time, args.new_time);
            if (action === 'cancel_appointment') return appointmentSchedulerSubagent.cancel_appointment(args.patient_id, args.appointment_id);
            break;

        case 'medical_records_subagent':
            setActiveAgent(AgentType.MEDICAL_RECORDS);
            await new Promise(r => setTimeout(r, 1500));
            if (action === 'retrieve_medical_summary') return medicalRecordsSubagent.retrieve_medical_summary(args.patient_id);
            if (action === 'get_lab_results') return medicalRecordsSubagent.get_lab_results(args.patient_id, args.date_range);
            break;

        case 'billing_and_insurance_subagent':
            setActiveAgent(AgentType.BILLING);
            await new Promise(r => setTimeout(r, 1000));
            if (action === 'process_payment') return billingAndInsuranceSubagent.process_payment(args.patient_id, args.amount, args.method);
            if (action === 'handle_billing_inquiry') return billingAndInsuranceSubagent.handle_billing_inquiry(args.patient_id, args.query);
            if (action === 'assist_insurance_claim') return billingAndInsuranceSubagent.assist_insurance_claim(args.patient_id, args.claim_details);
            break;
    }
    return { status: "error", message: "Action not recognized or tool failed." };
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isProcessing) return;

    const userMsg: ChatMessage = {
        id: Date.now().toString(),
        role: 'user',
        sender: 'User',
        content: input,
        timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsProcessing(true);
    setActiveAgent(AgentType.COORDINATOR);

    try {
        const response = await sendMessageToCoordinator(userMsg.content);
        const candidates = response.candidates;
        
        if (!candidates || candidates.length === 0) {
             throw new Error("No response from AI");
        }

        const firstPart = candidates[0].content.parts[0];
        
        if (firstPart.text) {
             setMessages(prev => [...prev, {
                id: Date.now().toString() + '-resp',
                role: 'model',
                sender: AgentType.COORDINATOR,
                content: firstPart.text,
                timestamp: new Date()
            }]);
        }

        if (candidates[0].content.parts.length > 0) {
             const functionCalls = candidates[0].content.parts.filter(p => p.functionCall).map(p => p.functionCall);

             for (const call of functionCalls) {
                 if (!call) continue;
                 
                 const toolName = call.name;
                 const args = call.args;
                 const result = await executeTool(toolName, args);

                 const agentName = toolName === 'patient_management_subagent' ? AgentType.PATIENT_MGMT :
                                   toolName === 'appointment_scheduler_subagent' ? AgentType.SCHEDULER :
                                   toolName === 'medical_records_subagent' ? AgentType.MEDICAL_RECORDS :
                                   toolName === 'billing_and_insurance_subagent' ? AgentType.BILLING : AgentType.COORDINATOR;

                 setMessages(prev => [...prev, {
                    id: Date.now().toString() + '-tool',
                    role: 'model',
                    sender: agentName,
                    content: \`Processed Request via \${toolName}.\`,
                    timestamp: new Date(),
                    toolCall: {
                        functionName: toolName,
                        args: args as any,
                        result: result
                    }
                 }]);
             }
        }

    } catch (error: any) {
        console.error("Error", error);
        setMessages(prev => [...prev, {
            id: Date.now().toString() + '-err',
            role: 'system',
            sender: AgentType.COORDINATOR,
            content: "Maaf, terjadi kesalahan saat menghubungkan ke sub-agen. Pastikan API Key Anda valid.",
            timestamp: new Date()
        }]);
    } finally {
        setIsProcessing(false);
        setActiveAgent(null);
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 font-sans overflow-hidden">
      <AgentStatus activeAgent={activeAgent} isProcessing={isProcessing} />

      <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full h-full bg-white shadow-2xl overflow-hidden relative">
        
        <header className="bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between z-20">
            <div className="flex items-center gap-3">
                <div className="bg-blue-600 p-2 rounded-lg">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                </div>
                <div>
                    <h1 className="text-xl font-bold text-slate-800 tracking-tight">MedCore AI</h1>
                    <p className="text-xs text-slate-400 font-medium">Hospital System Coordinator</p>
                </div>
            </div>
            <div className="hidden md:flex gap-2">
                <span className="h-3 w-3 rounded-full bg-emerald-500"></span>
                <span className="text-xs text-slate-500 font-medium">System Operational</span>
            </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 scrollbar-hide bg-slate-50/50">
            <div className="space-y-2">
                {messages.map((msg) => (
                    <ChatMessageItem key={msg.id} message={msg} />
                ))}
                {isProcessing && activeAgent === AgentType.COORDINATOR && (
                    <div className="flex items-center gap-2 text-slate-400 text-xs italic ml-4">
                        <span>Coordinator is analyzing request...</span>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
        </div>

        <div className="bg-white p-4 border-t border-slate-100 z-20">
            <form onSubmit={handleSend} className="relative flex items-center max-w-3xl mx-auto gap-3">
                <input 
                    type="text" 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Contoh: Jadwalkan janji temu dengan Dr. Smith pada Jumat jam 10..."
                    className="flex-1 bg-slate-100 text-slate-800 placeholder-slate-400 border-0 rounded-xl px-5 py-4 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all outline-none"
                    disabled={isProcessing}
                />
                <button 
                    type="submit"
                    disabled={isProcessing || !input.trim()}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl px-6 py-4 font-semibold transition-all shadow-lg hover:shadow-blue-500/30 flex items-center gap-2"
                >
                    <span>Send</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </button>
            </form>
            <p className="text-center text-[10px] text-slate-400 mt-2">
                MedCore AI demo powered by Google Gemini. Use mock data (e.g., ID: P-101).
            </p>
        </div>

      </div>
    </div>
  );
}`
};

// Write files
Object.entries(files).forEach(([filePath, content]) => {
  const fullPath = path.join(__dirname, filePath);
  ensureDirectoryExistence(fullPath);
  fs.writeFileSync(fullPath, content);
  console.log(`✅ Created ${filePath}`);
});

console.log("\nSetup complete! To run the app:");
console.log("1. npm install");
console.log("2. npm run dev");
