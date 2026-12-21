"use client";
import React, { useEffect } from "react";
import Image from "next/image";
import { useForm } from "@formspree/react";
import {
  ArrowUpRight,
  Award,
  Briefcase,
  CheckCircle2,
  Cpu,
  DoorOpen,
  ExternalLink,
  GraduationCap,
  Lock,
  Mail,
  MessageSquare,
  Send,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { experiences, projects, services, technologies } from "@/constants";
import { PROCESS_STAGES } from "./zones/ProcessDimensionZone";
import type { ZoneId } from "./types";

interface ZoneInspectorDrawerProps {
  activeZone: ZoneId;
  selectedSkill: string | null;
  selectedProjectName: string | null;
  selectedProcessId: string;
  isGateOpen: boolean;
  onSelectSkill: (name: string) => void;
  onSelectProject: (name: string) => void;
  onSelectProcess: (id: string) => void;
  onToggleGate: () => void;
  onOpenChatTab: (tab: "chatbot" | "livechat") => void;
  onCloseDrawer: () => void;
}

export default function ZoneInspectorDrawer({
  activeZone,
  selectedSkill,
  selectedProjectName,
  selectedProcessId,
  isGateOpen,
  onSelectSkill,
  onSelectProject,
  onSelectProcess,
  onToggleGate,
  onOpenChatTab,
  onCloseDrawer,
}: ZoneInspectorDrawerProps) {
  const [formState, handleFormSubmit, resetForm] = useForm("mgvwlylr");

  useEffect(() => {
    if (formState.succeeded) {
      const timer = setTimeout(() => resetForm(), 2500);
      return () => clearTimeout(timer);
    }
  }, [formState.succeeded, resetForm]);

  if (activeZone === "hub") return null;

  const activeSkillName = selectedSkill ?? technologies[0].name;
  const relatedProjects = projects.filter((p) =>
    p.tags.some((t) => {
      const tagLower = t.name.toLowerCase();
      const skillLower = activeSkillName.toLowerCase().replace(" js", "").replace(" 5", "").replace(" 3", "");
      return tagLower.includes(skillLower) || skillLower.includes(tagLower);
    })
  );

  const activeProject =
    projects.find((p) => p.name === selectedProjectName) ?? projects[10] ?? projects[0]; // ShaChat or first
  const activeProcess =
    PROCESS_STAGES.find((s) => s.id === selectedProcessId) ?? PROCESS_STAGES[0];

  return (
    <aside
      aria-label="Zone Inspector"
      className="fixed top-16 sm:top-20 right-3 left-3 sm:left-auto sm:right-6 sm:w-[400px] max-h-[62dvh] sm:max-h-[72dvh] z-35 rounded-2xl bg-[#070b16]/90 backdrop-blur-xl border border-white/15 shadow-2xl text-white flex flex-col overflow-hidden pointer-events-auto animate-in fade-in slide-in-from-right-4 duration-200"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-black/30 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300 truncate">
            {activeZone.replace("-", " ")}
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseDrawer}
          aria-label="Close zone panel"
          className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="p-4 overflow-y-auto custom-scrollbar space-y-4 text-xs sm:text-sm">
        {/* ZONE 01: ORIGIN CORE */}
        {activeZone === "origin-core" && (
          <>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white">
                Ganganathan — Full-Stack Developer
              </h3>
              <p className="text-xs text-gray-300 mt-1.5 leading-relaxed">
                Frontend-focused Full-Stack Developer crafting seamless, high-performance
                web experiences with <strong className="text-cyan-300">Next.js</strong>,{" "}
                <strong className="text-cyan-300">TypeScript</strong>,{" "}
                <strong className="text-cyan-300">Three.js</strong>,{" "}
                <strong className="text-cyan-300">Node.js</strong>,{" "}
                <strong className="text-cyan-300">Express.js</strong>, and{" "}
                <strong className="text-cyan-300">MongoDB</strong>.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {services.map((svc) => (
                <div
                  key={svc.title}
                  className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2"
                >
                  <Image
                    src={svc.icon}
                    alt={svc.title}
                    width={24}
                    height={24}
                    className="w-6 h-6 object-contain shrink-0"
                  />
                  <span className="text-[11px] font-semibold text-gray-200 leading-tight">
                    {svc.title}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-400">
                Verified Experience &amp; Education
              </p>
              {experiences.map((exp, idx) => (
                <div
                  key={`${exp.title}-${idx}`}
                  className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white flex items-center gap-1.5">
                      {exp.date.includes("Present") ? (
                        <Briefcase className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : exp.score.includes("CGPA") ? (
                        <GraduationCap className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      ) : (
                        <Award className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                      )}
                      <span className="truncate">{exp.title}</span>
                    </p>
                    <p className="text-[11px] text-gray-400 truncate">
                      {exp.company_name}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono text-cyan-300 shrink-0">
                    {exp.date}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ZONE 02: SKILL NETWORK */}
        {activeZone === "skill-network" && (
          <>
            <div className="flex flex-wrap gap-1.5">
              {technologies.map((tech) => {
                const selected = tech.name === activeSkillName;
                return (
                  <button
                    key={tech.name}
                    type="button"
                    onClick={() => onSelectSkill(tech.name)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono transition-colors cursor-pointer ${
                      selected
                        ? "bg-cyan-400 text-slate-950 font-bold"
                        : "bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10"
                    }`}
                  >
                    <Cpu className="w-3 h-3" />
                    <span>{tech.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-400/30 space-y-2">
              <div className="flex items-center gap-2.5">
                {(() => {
                  const found = technologies.find((t) => t.name === activeSkillName);
                  return found ? (
                    <Image
                      src={found.icon}
                      alt={found.name}
                      width={32}
                      height={32}
                      className="w-8 h-8 object-contain"
                    />
                  ) : null;
                })()}
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {activeSkillName}
                  </h3>
                  <p className="text-[11px] font-mono text-blue-300">
                    Active Portfolio Stack Node
                  </p>
                </div>
              </div>

              <p className="text-xs text-gray-200 leading-relaxed">
                {relatedProjects.length > 0
                  ? `Used across ${relatedProjects.length} shipped project${
                      relatedProjects.length > 1 ? "s" : ""
                    } in Ganganathan's Project Vault.`
                  : "Core engineering competency integrated into Ganganathan's full-stack development toolkit."}
              </p>

              {relatedProjects.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {relatedProjects.map((rp) => (
                    <span
                      key={rp.name}
                      className="px-2 py-0.5 rounded-md bg-black/40 border border-white/10 text-[10px] font-mono text-cyan-300"
                    >
                      {rp.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* ZONE 03: PROJECT VAULT */}
        {activeZone === "project-vault" && (
          <>
            <div className="flex gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
              {projects.map((p) => {
                const selected = p.name === activeProject.name;
                return (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => onSelectProject(p.name)}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-mono transition-colors cursor-pointer ${
                      selected
                        ? "bg-violet-500 text-white font-bold"
                        : "bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10"
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl overflow-hidden border border-white/10 bg-black/50">
              <div className="relative w-full h-36 bg-black">
                <Image
                  src={activeProject.image}
                  alt={activeProject.name}
                  fill
                  sizes="380px"
                  className="object-cover"
                />
              </div>
              <div className="p-3.5 space-y-2.5">
                <h3 className="text-base font-bold text-white">
                  {activeProject.name}
                </h3>
                <p className="text-xs text-gray-300 leading-relaxed">
                  {activeProject.description}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {activeProject.tags.map((tag) => (
                    <span
                      key={tag.name}
                      className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-cyan-300"
                    >
                      #{tag.name}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                  {activeProject.url ? (
                    <a
                      href={activeProject.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-bold text-[11px] transition-colors"
                    >
                      <span>Live Website</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 text-gray-400 font-mono text-[11px]">
                      Demo Not Publicly Hosted
                    </span>
                  )}

                  {activeProject.source_code_link ? (
                    <a
                      href={activeProject.source_code_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-mono text-[11px] transition-colors"
                    >
                      <span>GitHub</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 text-amber-300/80 font-mono text-[11px]">
                      <Lock className="w-3 h-3" />
                      <span>Private Repo</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ZONE 04: PROCESS DIMENSION */}
        {activeZone === "process-dimension" && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              {PROCESS_STAGES.map((ps) => {
                const selected = ps.id === activeProcess.id;
                return (
                  <button
                    key={ps.id}
                    type="button"
                    onClick={() => onSelectProcess(ps.id)}
                    className={`p-2 rounded-xl text-left text-[11px] font-mono transition-colors cursor-pointer border ${
                      selected
                        ? "bg-amber-400/20 border-amber-400 text-amber-200 font-bold"
                        : "bg-white/5 hover:bg-white/10 border-white/10 text-gray-300"
                    }`}
                  >
                    <span className="text-amber-400 mr-1">{ps.code}</span>
                    {ps.title}
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-2">
              <div className="flex items-center gap-2 text-amber-300 font-mono text-xs font-bold">
                <Wrench className="w-4 h-4" />
                <span>{`${activeProcess.code} // ${activeProcess.title}`}</span>
              </div>
              <p className="text-xs text-gray-200 leading-relaxed">
                {activeProcess.summary}
              </p>
              <ul className="space-y-1.5 pt-1">
                {activeProcess.details.map((d, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-[11px] text-gray-300"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {/* ZONE 05: CONNECTION GATE */}
        {activeZone === "connection-gate" && (
          <>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onToggleGate}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl font-mono text-xs font-bold transition-colors cursor-pointer ${
                  isGateOpen
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/40"
                }`}
              >
                <DoorOpen className="w-4 h-4" />
                <span>{isGateOpen ? "Close Airlock Gate" : "Open Portal Gate"}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onOpenChatTab("livechat")}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-mono cursor-pointer transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Supabase Live Chat</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenChatTab("chatbot")}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/40 text-violet-200 text-xs font-mono cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Assistant</span>
              </button>
            </div>

            {formState.succeeded ? (
              <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-center space-y-1">
                <p className="text-sm font-bold text-emerald-300">
                  Transmission Received
                </p>
                <p className="text-xs text-gray-300">
                  Thank you for reaching out. Ganganathan will reply shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-2.5">
                <p className="text-[10px] font-mono uppercase tracking-widest text-emerald-300 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" /> Direct Subspace Message
                </p>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="Your Name"
                  aria-label="Your Name"
                  className="w-full bg-black/50 border border-white/10 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="Your Email"
                  aria-label="Your Email"
                  className="w-full bg-black/50 border border-white/10 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <textarea
                  name="message"
                  required
                  rows={3}
                  placeholder="Your message..."
                  aria-label="Your Message"
                  className="w-full bg-black/50 border border-white/10 focus:border-emerald-400 rounded-xl px-3 py-2 text-xs text-white outline-none resize-none"
                />
                {formState.errors && (
                  <p className="text-xs text-rose-400">
                    Unable to send right now. Please verify your inputs.
                  </p>
                )}
                <button
                  type="submit"
                  disabled={formState.submitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-linear-to-r from-emerald-500 to-cyan-500 text-slate-950 font-mono font-bold text-xs cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {formState.submitting ? "Transmitting..." : "Send Message"}
                  </span>
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
