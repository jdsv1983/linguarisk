
import { GoogleGenAI, Type } from "@google/genai";
import { LanguageLevel, UserProfile, ChatMessage, Agent, Reading } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const MODEL_NAME = "gemini-2.0-flash"; // Using flash for speed and cost

export const geminiService = {
  /**
   * Evaluates user level based on a short conversation
   */
  async evaluateLevel(conversation: ChatMessage[], targetLanguage: string): Promise<LanguageLevel> {
    const prompt = `
      Basado en la siguiente conversación en ${targetLanguage}, evalúa el nivel del estudiante según el MCER (A1, A2, B1, B2, C1, C2).
      Responde ÚNICAMENTE con el código del nivel.
      
      Conversación:
      ${conversation.map(m => `${m.role}: ${m.content}`).join('\n')}
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    });

    const level = response.text?.trim() as LanguageLevel;
    return ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(level) ? level : 'A1';
  },

  /**
   * Agent chat response
   */
  async getAgentResponse(
    agent: Agent,
    history: ChatMessage[],
    userProfile: UserProfile
  ): Promise<string> {
    const systemInstruction = `
      Eres ${agent.name}, un ${agent.role}. 
      Personalidad: ${agent.personality}.
      Contexto: ${agent.context}.
      
      REGLAS:
      1. Habla ÚNICAMENTE en ${userProfile.targetLanguage}.
      2. Adapta tu vocabulario y velocidad al nivel ${userProfile.level} del estudiante.
      3. Sé realista. Si el estudiante comete errores graves, puedes mostrar confusión de forma amable.
      4. Mantén la conversación enfocada en el contexto actual.
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: history.map(m => ({ role: m.role, parts: [{ text: m.content }] })),
      config: {
        systemInstruction,
      }
    });

    return response.text || "Lo siento, no pude procesar tu mensaje.";
  },

  /**
   * Feedback on simulation
   */
  async getSimulationFeedback(
    agent: Agent,
    history: ChatMessage[],
    userProfile: UserProfile
  ): Promise<string> {
    const prompt = `
      Analiza la conversación anterior entre el estudiante (nivel ${userProfile.level}) y el personaje ${agent.name}.
      Proporciona retroalimentación constructiva en ${userProfile.nativeLanguage}.
      Incluye:
      1. Aciertos (qué hizo bien).
      2. Errores gramaticales o de vocabulario importantes.
      3. Sugerencias para sonar más natural.
      4. Un puntaje de "Audacia" (1-10) basado en cuánto se arriesgó a hablar.
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: [
        ...history.map(m => ({ role: m.role, parts: [{ text: m.content }] })),
        { role: 'user', parts: [{ text: prompt }] }
      ],
    });

    return response.text || "No se pudo generar retroalimentación.";
  },

  /**
   * Generate adaptive reading
   */
  async generateReading(userProfile: UserProfile): Promise<Reading> {
    const prompt = `
      Genera una lectura auténtica (como un blog, noticia o receta) en ${userProfile.targetLanguage} adaptada al nivel ${userProfile.level}.
      El tema debe ser relevante y actual.
      
      Responde en formato JSON con la siguiente estructura:
      {
        "title": "Título de la lectura",
        "content": "Contenido simplificado pero auténtico",
        "summary": "Resumen breve",
        "level": "${userProfile.level}",
        "source": "Nombre de un sitio web real ficticio",
        "date": "Fecha actual",
        "topic": "Tema (ej: Tecnología, Cultura, Gastronomía)",
        "vocabulary": [
          { "word": "palabra", "meaning": "significado en ${userProfile.nativeLanguage}", "example": "ejemplo de uso" }
        ],
        "questions": [
          { "question": "pregunta de comprensión", "options": ["opción 1", "opción 2", "opción 3"], "answer": 0 }
        ]
      }
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    return JSON.parse(response.text || "{}") as Reading;
  },

  /**
   * Diary feedback
   */
  async getDiaryFeedback(entry: string, userProfile: UserProfile): Promise<string> {
    const prompt = `
      El estudiante ha escrito la siguiente reflexión sobre una misión real en su diario de aventuras:
      "${entry}"
      
      Como mentor pedagógico experto en riesgo lingüístico, responde en ${userProfile.nativeLanguage} de forma motivadora.
      Valida su esfuerzo, comenta sobre su nivel de ansiedad y anímalo a seguir tomando riesgos.
      Mantén la respuesta breve (máximo 3 frases).
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    });

    return response.text || "¡Excelente trabajo tomando riesgos!";
  }
};
