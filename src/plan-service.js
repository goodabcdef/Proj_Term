import { createPlan, editPlan, toggleCompletion } from './plans.js';

// Command objects carry the operation and its arguments.
export const planCommands = {
  add: (input) => ({ execute: (repository) => repository.add(createPlan(input)) }),
  edit: (id, input) => ({ execute: (repository) => repository.update(id, (plan) => editPlan(plan, input)) }),
  toggle: (id) => ({ execute: (repository) => repository.update(id, toggleCompletion) }),
  remove: (id) => ({ execute: (repository) => repository.remove(id) }),
};

// Facade gives the UI one API for subscribing and carrying out plan changes.
export function createPlanService(repository, commands = planCommands) {
  const execute = (command) => command.execute(repository);
  return {
    observe: (next, fail) => repository.observe(next, fail),
    add: (input) => execute(commands.add(input)),
    edit: (id, input) => execute(commands.edit(id, input)),
    toggle: (id) => execute(commands.toggle(id)),
    remove: (id) => execute(commands.remove(id)),
  };
}
