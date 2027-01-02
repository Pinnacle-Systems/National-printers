import {
  get as _get,
  getOne as _getOne,
  getSearch as _getSearch,
  create as _create,
  update as _update,
  remove as _remove,
} from "../services/currency.service.js";

async function get(req, res) {
  try {
    res.json(await _get(req));
  } catch (err) {
    console.error("Error", err.message);
    res.json({ statusCode: 1, message: err.message });
  }
}

async function getOne(req, res) {
  try {
    res.json(await _getOne(req.params.id));
  } catch (err) {
    console.error("Error", err.message);
    res.json({ statusCode: 1, message: err.message });
  }
}

async function getSearch(req, res) {
  try {
    res.json(await _getSearch(req));
  } catch (err) {
    console.error("Error", err.message);
    res.json({ statusCode: 1, message: err.message });
  }
}

async function create(req, res) {
  try {
    res.json(await _create(req.body));
  } catch (err) {
    console.error("Error", err.message);
    res.json({ statusCode: 1, message: err.message });
  }
}

async function update(req, res) {
  try {
    res.json(await _update(req.params.id, req.body));
  } catch (err) {
    console.error("Error", err.message);
    res.json({ statusCode: 1, message: err.message });
  }
}

async function remove(req, res) {
  try {
    res.json(await _remove(req.params.id));
  } catch (err) {
    console.error("Error", err.message);
    res.json({ statusCode: 1, message: err.message });
  }
}

export { get, getOne, getSearch, create, update, remove };
