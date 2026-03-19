exports.up = function (knex) {
    return knex.schema.createTable('events', function (table) {
        table.increments('id');
        table.string('parcel_id').notNullable();
        table.string('event_type').notNullable();
        table.jsonb('data').notNullable();
        table.timestamp('created_at').defaultTo(knex.fn.now());
        table.index(['parcel_id']);
    });
};

exports.down = function (knex) {
    return knex.schema.dropTable('events');
};
