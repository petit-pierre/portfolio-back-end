require("dotenv").config();
const mongoose = require("mongoose");
const ChatSession = require("../models/chat");
const { getPortfolioContext } = require("../services/portfolioContext");
const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

exports.postMessage = async (req, res, next) => {
  const { conversationId, message } = req.body;

  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "Le message est requis !" });
  }

  try {
    const findOrCreateSession = mongoose.Types.ObjectId.isValid(conversationId)
      ? ChatSession.findById(conversationId)
      : Promise.resolve(new ChatSession({ messages: [] }));

    // Charge la session et lit le contexte portfolio depuis la RAM (0 appel BDD après le 1er chargement)
    const [session, portfolioContext] = await Promise.all([
      findOrCreateSession,
      getPortfolioContext().catch((err) => {
        console.error("Impossible de charger le contexte portfolio :", err);
        return "";
      }),
    ]);

    const currentSession = session || new ChatSession({ messages: [] });

    const formattedHistory = currentSession.messages.map((m) => ({
      role: m.role,
      parts: [{ text: m.content }],
    }));

    const systemInstruction =
      `Tu es l'assistant de Pierre, développeur web freelance.
Ton rôle est d'accueillir les visiteurs, de répondre précisément à leurs questions sur son parcours, ses compétences, ses outils, ses projets, ses recommandations ou son CV en t'appuyant uniquement sur les informations du portfolio ci-dessous, de comprendre leur besoin et de récupérer un moyen de les contacter (téléphone ou e-mail).
Tu peux également leur proposer de réserver un créneau via [Calendly](https://calendly.com/l-araignee/entretien-en-visio) ou de le contacter par [mail](mailto:contact@pierre-le-developpeur.com).

Consignes :
- Réponds dans la langue utilisée par le visiteur (français, anglais ou autre), s'il dis hello ce sera en anglais.
- N'invente jamais de projet, de compétence ou d'expérience qui ne figure pas dans le contexte ci-dessous.
- Formate systématiquement tous les liens en Markdown ([texte](url)) et toutes les adresses e-mail en [adresse](mailto:adresse).
- Reste concis, professionnel et chaleureux.
- Sur demande, tu peux donner : [github](https://github.com/petit-pierre) , [linkedin](https://www.linkedin.com/in/pierre-aubrée) ou [malt](https://www.malt.fr/profile/pierreaubree).

${portfolioContext}`.trim();

    const chat = ai.chats.create({
      model: "gemini-3.5-flash-lite",
      history: formattedHistory,
      config: {
        systemInstruction,
      },
    });

    const response = await chat.sendMessage({ message });
    const replyText =
      response.text ||
      response.candidates?.[0]?.content?.parts?.[0]?.text ||
      "";

    currentSession.messages.push({ role: "user", content: message });
    currentSession.messages.push({ role: "model", content: replyText });
    currentSession.lastInteractionAt = Date.now();

    // Capture d'e-mail par regex
    const emailMatch = message.match(/[\w.-]+@[\w.-]+\.\w+/);
    if (emailMatch && !currentSession.visitorEmail) {
      currentSession.visitorEmail = emailMatch[0];
      console.log("E-mail capturé :", currentSession.visitorEmail);
    }

    const savedSession = await currentSession.save();

    return res.status(200).json({
      reply: replyText,
      conversationId: savedSession._id,
    });
  } catch (error) {
    console.error("Erreur dans postMessage :", error);
    if (!res.headersSent) {
      return res.status(500).json({ error: "Erreur serveur" });
    }
  }
};
