@my-tests
Feature: View the status of my custom tests

  Scenario Outline: An author sees the status and activity of their tests
    Given I use a <screen> screen
    And I am logged in as a student
    And I have custom tests in each My tests status
    When I visit "/my-tests"
    Then My tests shows my custom tests with their subjects, badges, attempts and last modified dates
    And the My tests list fits on the screen

    Examples:
      | screen  |
      | desktop |
      | phone   |

  Scenario: An author filters tests by lifecycle status
    Given I am logged in as a student
    And I have custom tests in each My tests status
    When I visit "/my-tests"
    And I select the My tests status "Draft"
    Then My tests shows only "Draft" tests
    When I select the My tests status "Published"
    Then My tests shows only "Published" tests
    When I select the My tests status "Withdrawn"
    Then My tests shows only "Withdrawn" tests
    When I select the My tests status "All"
    Then My tests shows my custom tests with their subjects, badges, attempts and last modified dates

  @custom-test-publish
  Scenario: A test withdrawn by moderation stays visible without management actions
    Given I am logged in as a student
    And I have custom tests in each My tests status
    When I visit "/my-tests"
    And I select the My tests status "Withdrawn"
    Then my withdrawn test shows "Withdrawn" and keeps its submitted attempt count
    And my withdrawn test offers no edit, publish or visibility action
    And My tests does not say I was notified about the withdrawal
