"use strict";
const DB = require("../models");
const { Contact, ContactMessage } = DB.models;

module.exports = {
  findFirst: () => Contact.findOne(),
  createContact: (payload) => Contact.create(payload),
  updateContact: (contact, payload) => contact.update(payload),
  createMessage: (payload) => ContactMessage.create(payload),
  findMessages: (limit = 50) => ContactMessage.findAll({ order: [["id", "DESC"]], limit }),
  findMessageById: (id) => ContactMessage.findByPk(id),
  destroyMessage: (item) => item.destroy(),
};
