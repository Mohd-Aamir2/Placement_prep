const Progress = require('../models/Progress');

// GET /api/storage/:key
exports.getValue = async (req, res) => {
  try {
    const doc = await Progress.findOne({ userId: req.userId, key: req.params.key });
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json({ key: doc.key, value: doc.value });
  } catch (err) {
    res.status(500).json({ error: 'Failed to read value' });
  }
};

// POST /api/storage/:key   body: { value: <any JSON> }
exports.setValue = async (req, res) => {
  try {
    const { key } = req.params;
    if (key.length > 200) return res.status(400).json({ error: 'Key too long' });

    const value = typeof req.body.value === 'string' ? req.body.value : JSON.stringify(req.body.value);

    const doc = await Progress.findOneAndUpdate(
      { userId: req.userId, key },
      { userId: req.userId, key, value },
      { upsert: true, new: true }
    );
    res.json({ key: doc.key, value: doc.value });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save value' });
  }
};

// DELETE /api/storage/:key
exports.deleteValue = async (req, res) => {
  try {
    await Progress.deleteOne({ userId: req.userId, key: req.params.key });
    res.json({ key: req.params.key, deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete value' });
  }
};

// GET /api/storage?prefix=day:
exports.listKeys = async (req, res) => {
  try {
    const filter = { userId: req.userId };
    if (req.query.prefix) {
      filter.key = { $regex: '^' + req.query.prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') };
    }
    const docs = await Progress.find(filter).select('key -_id');
    res.json({ keys: docs.map((d) => d.key) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to list keys' });
  }
};
