Feature: Administrator attempts are clearly non-competitive
  In order to know my results never affect students
  As an administrator
  I want my own attempts to be labelled as validation

  Background:
    Given a published official test with 5 questions

  Scenario: The take page and the results label my attempt as validation
    Given I am logged in as an administrator
    When I start the test
    Then the attempt should be labelled "Validation – not competitive"
    When I choose "Mercury"
    Then I should see the answer status "Saved"
    When I submit the test
    Then I should be on the results page of my attempt
    And I should see "Validation – not competitive"

  Scenario: The validation label fits on a phone
    Given I use a phone screen
    And I am logged in as an administrator
    When I start the test
    Then the attempt should be labelled "Validation – not competitive"
    And the page should not scroll horizontally

  Scenario: A student's attempt is not labelled as validation
    Given I am logged in as a student
    When I start the test
    Then the attempt should not be labelled as validation
