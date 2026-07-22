export const typeDefs = `#graphql
  type User {
  id: ID!
  name: String!
  email: String!
}
  type Event {
    id: ID!
    title: String!
    available: Int!
    organizer: User!
  }

  type Query {
    events: [Event!]!
    event(id: ID!): Event
  }
 enum OrderStatus { PENDING CONFIRMED EXPIRED CANCELLED }

type Order {
  id: ID!
  eventId: ID!
  quantity: Int!
  status: OrderStatus!
}

type Mutation {
  createOrder(eventId: ID!, quantity: Int!): Order!
}
`;
