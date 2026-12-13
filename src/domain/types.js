// Tipos del dominio documentados con JSDoc. Son typedefs: no se exporta
// ningun valor en tiempo de ejecucion. Los repos y servicios los usan como
// referencia estructural y como contrato para una futura migracion a BD.

/**
 * @typedef {Object} User
 * @property {string} id
 * @property {string} name
 * @property {string} [email]
 * @property {"admin"|"user"} [globalRole]
 * @property {number} createdAt
 */

/**
 * @typedef {Object} ProjectMember
 * @property {string} userId
 * @property {"owner"|"editor"|"viewer"} role
 */

/**
 * @typedef {Object} Project
 * @property {string} id
 * @property {string} name
 * @property {string} color
 * @property {string} iconKey
 * @property {string|null} ownerId
 * @property {ProjectMember[]} members
 */

/**
 * @typedef {Object} Task
 * @property {string} id
 * @property {string} title
 * @property {string} notes
 * @property {string|null} deadline        // "YYYY-MM-DD" o null
 * @property {"low"|"med"|"high"} priority
 * @property {string} projectId
 * @property {boolean} done
 * @property {number} createdAt
 * @property {string|null} assigneeId
 * @property {string|null} createdBy
 */

/**
 * @typedef {Object} Subtask
 * @property {string} id
 * @property {string} taskId
 * @property {string} title
 * @property {boolean} done
 * @property {number} createdAt
 */

/**
 * @typedef {Object} Comment
 * @property {string} id
 * @property {string} taskId
 * @property {string|null} authorId
 * @property {string} body
 * @property {number} createdAt
 */

/**
 * @typedef {Object} AttachmentMeta
 * @property {string} id
 * @property {string} taskId
 * @property {string} name
 * @property {number} size
 * @property {string} mimeType
 * @property {number} createdAt
 * @property {string|null} uploadedBy
 */

/**
 * @typedef {Object} Settings
 * @property {string} selectedProjectId   // "all" o id de proyecto
 * @property {"all"|"pending"|"done"|"soon"} filter
 * @property {string|null} currentUserId
 */

export {}; // Mantiene el fichero como modulo ESM aunque solo exporte tipos.
