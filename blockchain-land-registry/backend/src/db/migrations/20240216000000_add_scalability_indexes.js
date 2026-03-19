exports.up = function (knex) {
    return knex.schema.alterTable('events', function (table) {
        table.index(['event_type']);
        table.index(['created_at']);
        table.index(['parcel_id', 'created_at']);
    });
};

exports.down = function (knex) {
    return knex.schema.alterTable('events', function (table) {
        table.dropIndex(['event_type']);
        table.dropIndex(['created_at']);
        table.dropIndex(['parcel_id', 'created_at']);
    });
};
