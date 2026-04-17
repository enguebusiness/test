-- Migration 018 : champ cadeau anniversaire client
ALTER TABLE automation_configs ADD COLUMN birthday_reward_label TEXT;
