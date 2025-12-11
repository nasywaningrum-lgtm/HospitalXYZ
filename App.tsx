import React, { useState, useRef, useEffect } from 'react';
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
    console.log(`Executing ${toolName} with`, args);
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
                    content: `Processed Request via ${toolName}.`,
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
}