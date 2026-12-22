import {
  createSuggestion,
  getMySuggestions,
} from '../services/suggestionService.js';

export async function submitNewSuggestion(req, res) {
  const suggestion = await createSuggestion(req.user._id, req.validatedBody);
  res.status(201).json({ suggestion });
}

export async function listMySuggestions(req, res) {
  const result = await getMySuggestions(req.user._id, req.validatedQuery);
  res.status(200).json(result);
}
